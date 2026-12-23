package com.myhomegym;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.ObjectMapper;

/** Importar entrenos de otra app: o entra todo, con sus récords, o no cambia nada (RN-6.18, RN-6.20). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkoutImportApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    private final String tag = UUID.randomUUID().toString().substring(0, 8);
    private String token;

    @BeforeEach
    void register() throws Exception {
        token = newUser();
    }

    private String newUser() throws Exception {
        String user = "imp" + UUID.randomUUID().toString().substring(0, 12);
        String response = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + user + "\",\"password\":\"contrasena-segura\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("accessToken").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String bearer, String body) throws Exception {
        return mvc.perform(request.header("Authorization", "Bearer " + bearer)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions importing(String bearer, String set, String remove) throws Exception {
        return send(post("/api/data/import-workouts"), bearer, """
                {"exercises": [{"id": "ej-%1$s", "nombre": "Landmine Row", "grupoMuscularPrimario": "espalda"}],
                 "trainings": [{"id": "tr-%1$s", "fecha": "2024-03-28T16:29:00.000Z", "duracionMinutos": 65,
                                "volumenTotal": 800, "completado": true}],
                 "sets": [%2$s],
                 "records": {"remove": [%3$s],
                             "add": [{"id": "pr-%1$s", "ejercicioId": "ej-%1$s", "tipo": "peso_maximo", "valor": 80,
                                      "fecha": "2024-03-28T16:29:00.000Z", "detalle": "80kg x 10 reps"}]}}
                """.formatted(tag, set, remove));
    }

    private String set(String id, String trainingId, int reps) {
        return """
                {"id": "%s-%s", "entrenamientoId": "%s", "ejercicioId": "ej-%s", "serieNumero": 1,
                 "repeticionesRealizadas": %d, "pesoUtilizado": 80, "type": "normal",
                 "fecha": "2024-03-28T16:29:00.000Z"}""".formatted(id, tag, trainingId, tag, reps);
    }

    private String goodSet() {
        return set("s1", "tr-" + tag, 10);
    }

    private void saveRecord(String bearer, String id) throws Exception {
        send(put("/api/personal-records/" + id), bearer, """
                {"id": "%s", "ejercicioId": "ej-%s", "tipo": "peso_maximo", "valor": 60,
                 "fecha": "2026-11-16T10:00:00.000Z"}""".formatted(id, tag)).andExpect(status().is2xxSuccessful());
    }

    private void expectCounts(String bearer, int each) throws Exception {
        for (String path : new String[] { "trainings", "performed-sets", "custom-exercises" }) {
            mvc.perform(get("/api/" + path).header("Authorization", "Bearer " + bearer))
                    .andExpect(jsonPath("$", hasSize(each)));
        }
    }

    @Test
    void savesWorkoutsExercisesAndRecordsTogether() throws Exception {
        saveRecord(token, "viejo-" + tag);
        saveRecord(token, "sigue-" + tag);

        importing(token, goodSet(), "\"viejo-" + tag + "\"").andExpect(status().isNoContent());

        expectCounts(token, 1);
        mvc.perform(get("/api/custom-exercises").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$[0].esPersonalizado").value(true));
        mvc.perform(get("/api/personal-records").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$[*].id", containsInAnyOrder("pr-" + tag, "sigue-" + tag)));
    }

    @Test
    void anythingInvalidChangesNothing() throws Exception {
        saveRecord(token, "viejo-" + tag);
        String remove = "\"viejo-" + tag + "\"";

        importing(token, set("s1", "tr-" + tag, -1), remove).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));
        // Una serie que no es de ninguno de los entrenos que llegan se quedaría suelta.
        importing(token, goodSet() + "," + set("s2", "otro", 5), remove).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));
        send(post("/api/data/import-workouts"), token, "{}").andExpect(status().isBadRequest());

        expectCounts(token, 0);
        mvc.perform(get("/api/personal-records").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$[*].id", containsInAnyOrder("viejo-" + tag)));
    }

    @Test
    void theSameImportTwiceIsRejectedInsteadOfDuplicatingRecords() throws Exception {
        importing(token, goodSet(), "").andExpect(status().isNoContent());
        importing(token, goodSet(), "").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_ID"));
        expectCounts(token, 1);
    }

    @Test
    void neverTouchesAnotherUsersData() throws Exception {
        String other = newUser();
        saveRecord(other, "ajeno-" + tag);

        importing(token, goodSet(), "\"ajeno-" + tag + "\"").andExpect(status().isNoContent());

        mvc.perform(get("/api/personal-records").header("Authorization", "Bearer " + other))
                .andExpect(jsonPath("$[*].id", containsInAnyOrder("ajeno-" + tag)));
        expectCounts(other, 0);
        mvc.perform(post("/api/data/import-workouts").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }
}
