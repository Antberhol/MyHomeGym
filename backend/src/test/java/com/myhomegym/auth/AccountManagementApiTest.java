package com.myhomegym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.myhomegym.common.OwnedRepository;
import com.myhomegym.domain.NotificationSettingsRepository;

import jakarta.servlet.http.Cookie;

/** Cambiar la contraseña, cerrar las demás sesiones y borrar la cuenta (FR-1.10 a FR-1.12, RN-1.15 a RN-1.18). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccountManagementApiTest {

    private static final String PASSWORD = "contrasena-segura";
    private static final String NEW_PASSWORD = "otra-contrasena-nueva";

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    List<OwnedRepository<?>> ownedData;

    @Autowired
    NotificationSettingsRepository settings;

    @Autowired
    UserAccountRepository users;

    private record Session(long userId, String token, Cookie refresh) {
    }

    private String username;
    private Session phone;
    private Session laptop;

    @BeforeEach
    void openTwoSessions() throws Exception {
        username = "cuenta-" + UUID.randomUUID().toString().substring(0, 8);
        phone = session(credentials("register", PASSWORD).andExpect(status().isCreated()));
        laptop = session(credentials("login", PASSWORD).andExpect(status().isOk()));
    }

    private ResultActions credentials(String action, String password) throws Exception {
        return mvc.perform(post("/api/auth/" + action).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"));
    }

    private Session session(ResultActions result) throws Exception {
        MvcResult response = result.andReturn();
        JsonNode body = mapper.readTree(response.getResponse().getContentAsString());
        return new Session(body.at("/user/id").asLong(), "Bearer " + body.get("accessToken").asText(),
                response.getResponse().getCookie("mhg_refresh"));
    }

    private ResultActions as(Session session, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", session.token()));
    }

    private ResultActions changePassword(Session session, String current, String next) throws Exception {
        return as(session, put("/api/auth/password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}"));
    }

    private ResultActions deleteAccount(Session session, String password) throws Exception {
        return as(session, post("/api/auth/delete-account").contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"" + password + "\"}"));
    }

    private ResultActions signOutOthers(Session session, String password) throws Exception {
        return as(session, post("/api/auth/logout-others").contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"" + password + "\"}"));
    }

    @Test
    void changingThePasswordClosesEveryOtherSessionAtOnceAndKeepsThisOne() throws Exception {
        Session renewed = session(changePassword(phone, PASSWORD, NEW_PASSWORD).andExpect(status().isOk())
                .andExpect(cookie().httpOnly("mhg_refresh", true)));

        // El otro dispositivo queda fuera ya, sin esperar a que caduque su token de 15 minutos.
        as(laptop, get("/api/routines")).andExpect(status().isUnauthorized());
        as(phone, get("/api/routines")).andExpect(status().isUnauthorized());
        // Y que intente renovar con su cookie antigua no puede cerrar la sesión nueva (RN-1.07).
        mvc.perform(post("/api/auth/refresh").cookie(laptop.refresh())).andExpect(status().isUnauthorized());
        as(renewed, get("/api/routines")).andExpect(status().isOk());
        mvc.perform(post("/api/auth/refresh").cookie(renewed.refresh())).andExpect(status().isOk());

        credentials("login", PASSWORD).andExpect(status().isUnauthorized());
        credentials("login", NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void signingOutTheOtherDevicesKeepsThisOneAndThePassword() throws Exception {
        Session renewed = session(signOutOthers(phone, PASSWORD).andExpect(status().isOk())
                .andExpect(cookie().httpOnly("mhg_refresh", true)));

        as(laptop, get("/api/routines")).andExpect(status().isUnauthorized());
        // Que el otro dispositivo intente renovar no puede cerrar esta sesión (RN-1.07).
        mvc.perform(post("/api/auth/refresh").cookie(laptop.refresh())).andExpect(status().isUnauthorized());
        as(renewed, get("/api/routines")).andExpect(status().isOk());
        mvc.perform(post("/api/auth/refresh").cookie(renewed.refresh())).andExpect(status().isOk());

        credentials("login", PASSWORD).andExpect(status().isOk());
    }

    @Test
    void signingOutTheOtherDevicesNeedsThePasswordAndASession() throws Exception {
        signOutOthers(phone, "no-es-esta").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        signOutOthers(phone, "").andExpect(status().isBadRequest());
        signOutOthers(new Session(0, "", null), PASSWORD).andExpect(status().isUnauthorized());
        as(laptop, get("/api/routines")).andExpect(status().isOk());
        mvc.perform(post("/api/auth/refresh").cookie(laptop.refresh())).andExpect(status().isOk());
    }

    @Test
    void aWrongCurrentPasswordChangesNothingAndCountsAsAFailedAttempt() throws Exception {
        for (int i = 0; i < 4; i++) {
            changePassword(phone, "no-es-esta", NEW_PASSWORD).andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        }
        deleteAccount(phone, "no-es-esta").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));

        // Cinco fallos seguidos, sean donde sean: ni con la contraseña buena.
        changePassword(phone, PASSWORD, NEW_PASSWORD).andExpect(status().isTooManyRequests());
        deleteAccount(phone, PASSWORD).andExpect(status().isTooManyRequests());
        as(laptop, get("/api/routines")).andExpect(status().isOk());
    }

    @Test
    void theNewPasswordFollowsTheSameRulesAndBothActionsNeedASession() throws Exception {
        changePassword(phone, PASSWORD, "corta").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));
        changePassword(phone, PASSWORD, "a".repeat(129)).andExpect(status().isBadRequest());
        credentials("login", PASSWORD).andExpect(status().isOk());

        Session nobody = new Session(0, "", null);
        changePassword(nobody, PASSWORD, NEW_PASSWORD).andExpect(status().isUnauthorized());
        deleteAccount(nobody, PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheAccountRemovesEveryTraceAndNothingFromOthers() throws Exception {
        String victim = username;
        Session deleted = phone;
        Session otherDevice = laptop;
        fillEveryKindOfData(deleted);
        openTwoSessions(); // Otra cuenta, que no se debe tocar.
        Session bystander = phone;
        fillEveryKindOfData(bystander);

        deleteAccount(deleted, PASSWORD).andExpect(status().isNoContent()).andExpect(cookie().maxAge("mhg_refresh", 0));

        for (OwnedRepository<?> repository : ownedData) {
            assertThat(repository.findAllByOwnerId(deleted.userId())).as(repository.toString()).isEmpty();
            assertThat(repository.findAllByOwnerId(bystander.userId())).isNotEmpty();
        }
        assertThat(settings.findById(deleted.userId())).isEmpty();
        assertThat(settings.findById(bystander.userId())).isPresent();
        assertThat(users.findByUsernameIgnoreCase(victim)).isEmpty();

        // Ningún dispositivo puede seguir usando la cuenta, ni crear datos sin dueño.
        as(deleted, get("/api/routines")).andExpect(status().isUnauthorized());
        as(otherDevice, put("/api/routines/" + UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Huérfana\"}")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(otherDevice.refresh())).andExpect(status().isUnauthorized());

        // El nombre queda libre, y quien lo use después empieza de cero.
        username = victim;
        Session reborn = session(credentials("register", PASSWORD).andExpect(status().isCreated()));
        assertThat(reborn.userId()).isNotEqualTo(deleted.userId());
        as(reborn, get("/api/routines")).andExpect(jsonPath("$.length()").value(0));
    }

    /** Un registro de cada tipo. Si se añade un tipo de dato nuevo, este test falla hasta que se borre también. */
    private void fillEveryKindOfData(Session session) throws Exception {
        String backup = """
                {"userProfile":[{"id":"#","pesoCorporal":80,"altura":178}],
                 "ejerciciosCatalogo":[{"id":"#","nombre":"Remo","grupoMuscularPrimario":"espalda","esPersonalizado":true}],
                 "rutinas":[{"id":"#","nombre":"Empuje"}],
                 "rutinaCarpetas":[{"id":"#","nombre":"Fuerza"}],
                 "rutinaEjercicios":[{"id":"#","rutinaId":"r","ejercicioId":"Pullups","orden":1,"series":3,"repeticiones":"5"}],
                 "entrenamientosRegistrados":[{"id":"#","fecha":"2026-12-01T10:00:00Z"}],
                 "ejerciciosRealizados":[{"id":"#","entrenamientoId":"t","ejercicioId":"Pullups","fecha":"2026-12-01T10:00:00Z"}],
                 "medidasCorporalesHistorico":[{"id":"#","pesoCorporal":80,"fechaRegistro":"2026-12-01T10:00:00Z"}],
                 "prs":[{"id":"#","ejercicioId":"Pullups","tipo":"peso_maximo","valor":10,"fecha":"2026-12-01T10:00:00Z"}],
                 "notasEjercicios":[{"id":"#","ejercicioId":"Pullups","texto":"Codos"}],
                 "notificationSettings":[{"streakWarningHour":20}]}
                """;
        while (backup.contains("#")) {
            backup = backup.replaceFirst("#", UUID.randomUUID().toString());
        }
        as(session, post("/api/data/import").contentType(MediaType.APPLICATION_JSON).content(backup))
                .andExpect(status().isNoContent());
        for (OwnedRepository<?> repository : ownedData) {
            assertThat(repository.findAllByOwnerId(session.userId())).as("sin datos de prueba: " + repository).isNotEmpty();
        }
    }
}
