package com.myhomegym;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;

/** Todo error de la API sale como {error, code}, no enseña detalles internos y no deja cambios a medias (RN-6.11, RN-6.15). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(ErrorHandlingApiTest.BrokenController.class)
class ErrorHandlingApiTest {

    /** Simula un fallo de programación en cualquier endpoint. */
    @TestConfiguration
    @RestController
    static class BrokenController {

        @GetMapping("/api/prueba-de-fallo")
        String fail() {
            throw new IllegalStateException("detalle interno que nadie debe ver");
        }
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private String user;

    @BeforeEach
    void register() throws Exception {
        String username = "errores-" + UUID.randomUUID().toString().substring(0, 8);
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"contrasena-segura\"}"))
                .andReturn().getResponse().getContentAsString();
        user = "Bearer " + mapper.readTree(body).get("accessToken").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request.header("Authorization", user).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void aPatchWithAWrongTypeChangesNothing() throws Exception {
        String url = "/api/performed-sets/" + UUID.randomUUID();
        send(put(url), "{\"entrenamientoId\":\"t1\",\"ejercicioId\":\"Pullups\",\"repeticionesRealizadas\":8,"
                + "\"pesoUtilizado\":50,\"fecha\":\"2026-11-16T10:00:00Z\"}").andExpect(status().isOk());

        // El peso es válido y va primero: antes se guardaba aunque la petición fallase.
        send(patch(url), "{\"pesoUtilizado\":60,\"repeticionesRealizadas\":\"muchas\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_JSON"));
        send(patch(url), "[1,2]").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("BAD_JSON"));

        mvc.perform(get(url).header("Authorization", user)).andExpect(jsonPath("$.pesoUtilizado").value(50.0));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "/api/routines/bulk | [null]",
            "/api/data/merge | {\"rutinas\":[null]}",
            "/api/data/import | {\"rutinas\":[null]}",
            "/api/trainings/complete | {\"training\":{\"id\":\"q\",\"fecha\":\"2026-11-16T10:00:00Z\"},\"sets\":[null]}",
            "/api/routine-exercises/reorder | [null]",
            "/api/routine-exercises/reorder | [{\"id\":\"x\"}]",
    })
    void emptyListItemsAreAValidationErrorNotACrash(String path, String json) throws Exception {
        send(post(path), json).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION"));
    }

    @Test
    void aTextThatDoesNotFitIsAValidationError() throws Exception {
        send(put("/api/routines/" + UUID.randomUUID()),
                "{\"nombre\":\"Empuje\",\"updatedAt\":\"" + "9".repeat(300) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));
    }

    @Test
    void validationMessagesNameTheFieldAndNoInternalClass() throws Exception {
        send(post("/api/data/import"), "{\"notificationSettings\":[{\"streakWarningHour\":99}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error").value(containsString("streakWarningHour")))
                .andExpect(content().string(not(containsString("com.myhomegym"))));
    }

    @Test
    void unexpectedFailuresHideTheirDetails() throws Exception {
        mvc.perform(get("/api/prueba-de-fallo").header("Authorization", user))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(content().string(not(containsString("detalle interno"))));
    }

    @Test
    void frameworkErrorsUseTheSameFormat() throws Exception {
        mvc.perform(get("/api/no-existe").header("Authorization", user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(post("/api/health").header("Authorization", user))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().string("Allow", containsString("GET")))
                .andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
        mvc.perform(put("/api/routines/x").header("Authorization", user).contentType(MediaType.TEXT_PLAIN).content("x"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_MEDIA_TYPE"));
    }
}
