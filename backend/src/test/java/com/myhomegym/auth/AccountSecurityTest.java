package com.myhomegym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Contraseñas largas y limpieza de sesiones caducadas (RN-1.02, RN-1.13). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccountSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    RefreshTokenRepository refreshTokens;

    private ResultActions auth(String action, String username, String password) throws Exception {
        return mvc.perform(post("/api/auth/" + action).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"));
    }

    @Test
    void passwordsOfUpTo128CharactersWorkAndEveryCharacterCounts() throws Exception {
        String longPassword = "ñ".repeat(60) + "a".repeat(68); // 128 letras, 188 bytes
        auth("register", "larga", longPassword).andExpect(status().isCreated());
        auth("login", "larga", longPassword).andExpect(status().isOk());

        // BCrypt solo mira 72 bytes: sin el resumen previo, estas también entrarían.
        auth("login", "larga", longPassword.substring(0, 127) + "b").andExpect(status().isUnauthorized());
        auth("login", "larga", longPassword.substring(0, 100)).andExpect(status().isUnauthorized());

        auth("register", "larguisima", "a".repeat(129)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));
    }

    @Test
    void passwordsSavedByEarlierVersionsStillWork() {
        String earlier = new BCryptPasswordEncoder(12).encode("contrasena-segura");
        assertThat(encoder.matches("contrasena-segura", earlier)).isTrue();
        assertThat(encoder.matches("otra-contrasena", earlier)).isFalse();
    }

    @Test
    void expiredRefreshTokensAreDeletedButRevokedOnesAreKeptToDetectReuse() throws Exception {
        Instant now = Instant.now();
        refreshTokens.save(new RefreshToken(1L, "caducado", now.minus(Duration.ofDays(1))));
        RefreshToken revoked = new RefreshToken(1L, "revocado", now.plus(Duration.ofDays(1)));
        revoked.revoke();
        refreshTokens.save(revoked);

        auth("register", "limpieza", "contrasena-segura").andExpect(status().isCreated());

        assertThat(refreshTokens.findByTokenHash("caducado")).isEmpty();
        assertThat(refreshTokens.findByTokenHash("revocado")).isPresent();
    }
}
