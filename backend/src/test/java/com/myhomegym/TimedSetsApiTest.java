package com.myhomegym;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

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

/** Series medidas en segundos: guardarlas, corregirlas, su récord y su objetivo en la rutina (FR-3.20). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TimedSetsApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private String register() throws Exception {
        String username = "tiempo-" + UUID.randomUUID().toString().substring(0, 8);
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"contrasena-segura\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + mapper.readTree(body).get("accessToken").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, String json) throws Exception {
        return mvc.perform(request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions savePlank(String user, String training, String set, int seconds) throws Exception {
        return send(post("/api/trainings/complete"), user, """
                {"training":{"id":"%s","fecha":"2026-12-10T10:00:00.000Z","completado":true,"volumenTotal":0},
                 "sets":[{"id":"%s","entrenamientoId":"x","ejercicioId":"Plank","serieNumero":1,
                  "repeticionesRealizadas":0,"duracionSegundos":%d,"pesoUtilizado":10,"type":"normal",
                  "fecha":"2026-12-10T10:00:00.000Z"}]}
                """.formatted(training, set, seconds));
    }

    private ResultActions correct(String user, String training, String set, String fields) throws Exception {
        return send(post("/api/trainings/" + training + "/correction"), user, """
                {"sets":[{"id":"%s",%s}],"volumenTotal":0,"updatedAt":"2026-12-11T08:00:00.000Z",
                 "records":{"remove":[],"add":[]}}
                """.formatted(set, fields));
    }

    private ResultActions sets(String user) throws Exception {
        return mvc.perform(get("/api/performed-sets").header("Authorization", user)).andExpect(status().isOk());
    }

    @Test
    void aTimedSetIsSavedWithItsSeconds() throws Exception {
        String user = register();
        String set = UUID.randomUUID().toString();

        savePlank(user, UUID.randomUUID().toString(), set, 75).andExpect(status().isCreated());

        sets(user).andExpect(jsonPath("$[0].id").value(set))
                .andExpect(jsonPath("$[0].duracionSegundos").value(75))
                .andExpect(jsonPath("$[0].repeticionesRealizadas").value(0));
    }

    @Test
    void impossibleDurationsAreRejected() throws Exception {
        String user = register();

        savePlank(user, UUID.randomUUID().toString(), UUID.randomUUID().toString(), -1)
                .andExpect(status().isBadRequest());
        savePlank(user, UUID.randomUUID().toString(), UUID.randomUUID().toString(), 86_401)
                .andExpect(status().isBadRequest());

        sets(user).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void correctingATimedSetChangesItsSeconds() throws Exception {
        String user = register();
        String training = UUID.randomUUID().toString();
        String set = UUID.randomUUID().toString();
        savePlank(user, training, set, 75);

        correct(user, training, set, "\"repeticionesRealizadas\":0,\"duracionSegundos\":90,\"pesoUtilizado\":10")
                .andExpect(status().isOk());
        sets(user).andExpect(jsonPath("$[0].duracionSegundos").value(90));

        correct(user, training, set, "\"repeticionesRealizadas\":0,\"duracionSegundos\":-5,\"pesoUtilizado\":10")
                .andExpect(status().isBadRequest());
        sets(user).andExpect(jsonPath("$[0].duracionSegundos").value(90));
    }

    /** Una app antigua en caché no manda los segundos: no puede borrarlos sin querer. */
    @Test
    void aCorrectionWithoutSecondsLeavesThemAlone() throws Exception {
        String user = register();
        String training = UUID.randomUUID().toString();
        String set = UUID.randomUUID().toString();
        savePlank(user, training, set, 75);

        correct(user, training, set, "\"repeticionesRealizadas\":0,\"pesoUtilizado\":12.5").andExpect(status().isOk());

        sets(user).andExpect(jsonPath("$[0].duracionSegundos").value(75))
                .andExpect(jsonPath("$[0].pesoUtilizado").value(12.5));
    }

    @Test
    void theLongestTimeIsAValidRecord() throws Exception {
        String user = register();
        send(put("/api/personal-records/" + UUID.randomUUID()), user, """
                {"ejercicioId":"Plank","tipo":"tiempo_mismo_peso","valor":90,"fecha":"2026-12-10T10:00:00.000Z",
                 "detalle":"a 0kg"}
                """).andExpect(status().isOk());
    }

    @Test
    void routinesKeepATargetTimeAndOwnExercisesCanBeTimed() throws Exception {
        String user = register();
        String exercise = UUID.randomUUID().toString();
        send(put("/api/custom-exercises/" + exercise), user, """
                {"nombre":"Sentadilla en pared","grupoMuscularPrimario":"piernas","porTiempo":true}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.porTiempo").value(true));

        String item = """
                {"rutinaId":"r1","ejercicioId":"%s","orden":1,"series":3,"segundosObjetivo":%d}
                """;
        send(put("/api/routine-exercises/" + UUID.randomUUID()), user, item.formatted(exercise, 45))
                .andExpect(status().isOk()).andExpect(jsonPath("$.segundosObjetivo").value(45));
        send(put("/api/routine-exercises/" + UUID.randomUUID()), user, item.formatted(exercise, 0))
                .andExpect(status().isBadRequest());
    }
}
