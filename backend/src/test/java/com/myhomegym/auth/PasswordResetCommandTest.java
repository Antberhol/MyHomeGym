package com.myhomegym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.context.ConfigurableApplicationContext;

import com.myhomegym.ServerCommand;
import com.myhomegym.ServerCommand.Result;
import com.myhomegym.auth.AuthDtos.LoginRequest;
import com.myhomegym.auth.AuthDtos.RegisterRequest;
import com.myhomegym.common.ApiException;

/**
 * Restablecer una contraseña olvidada desde el ordenador del servidor (FR-1.13, RN-1.19, RN-1.20). La orden se
 * ejecuta en otro proceso, como haría una persona, contra una base de datos en disco.
 */
class PasswordResetCommandTest {

    private static final String PASSWORD = "contrasena-olvidada";
    private static final Pattern NEW_PASSWORD = Pattern.compile("(?:[a-z2-9]{4}-){3}[a-z2-9]{4}");

    @TempDir
    Path dataDir;

    @Test
    void givesANewPasswordAndClosesEverySessionWithoutTouchingOtherAccounts() throws Exception {
        String anaSession;
        String luisSession;
        try (ConfigurableApplicationContext app = startServer()) {
            AuthService auth = app.getBean(AuthService.class);
            anaSession = auth.register(new RegisterRequest("Ana", PASSWORD, null)).refreshToken();
            luisSession = auth.register(new RegisterRequest("luis", PASSWORD, null)).refreshToken();

            // Con la app en marcha no se puede: lo dice y no cambia nada.
            Result busy = run("--reset-password=ana");
            assertThat(busy.exitCode()).isEqualTo(1);
            assertThat(busy.output()).contains("en marcha").doesNotContain("Exception").doesNotContainPattern(NEW_PASSWORD);
            auth.login(new LoginRequest("ana", PASSWORD));
        }

        // Da igual cómo se escriban las mayúsculas, igual que al entrar.
        Result reset = run("--reset-password=ANA");
        assertThat(reset.exitCode()).as(reset.output()).isZero();
        Matcher password = NEW_PASSWORD.matcher(reset.output());
        assertThat(password.find()).as(reset.output()).isTrue();

        try (ConfigurableApplicationContext app = startServer()) {
            AuthService auth = app.getBean(AuthService.class);
            auth.login(new LoginRequest("ana", password.group()));
            assertThatThrownBy(() -> auth.login(new LoginRequest("ana", PASSWORD))).isInstanceOf(ApiException.class);
            assertThatThrownBy(() -> auth.refresh(anaSession)).isInstanceOf(ApiException.class);

            auth.login(new LoginRequest("luis", PASSWORD));
            auth.refresh(luisSession);
        }
    }

    @Test
    void anUnknownOrMissingNameListsTheAccountsAndChangesNothing() throws Exception {
        try (ConfigurableApplicationContext app = startServer()) {
            app.getBean(AuthService.class).register(new RegisterRequest("ana", PASSWORD, null));
        }

        for (String option : List.of("--reset-password=anna", "--reset-password=", "--reset-password")) {
            Result result = run(option);
            assertThat(result.exitCode()).as(option).isEqualTo(1);
            assertThat(result.output()).as(option).contains("ana").doesNotContain("Exception")
                    .doesNotContainPattern(NEW_PASSWORD);
        }

        try (ConfigurableApplicationContext app = startServer()) {
            app.getBean(AuthService.class).login(new LoginRequest("ana", PASSWORD));
        }
    }

    @Test
    void inAFolderWithoutDataItSaysSoAndCreatesNothing() throws Exception {
        Path empty = dataDir.resolve("otra-carpeta");
        Result result = ServerCommand.run(empty, "--reset-password=ana");

        assertThat(result.exitCode()).isEqualTo(1);
        assertThat(result.output()).contains(empty.toString()).doesNotContain("Exception");
        assertThat(Files.exists(empty)).isFalse();
    }

    private ConfigurableApplicationContext startServer() {
        return ServerCommand.startServer(dataDir);
    }

    private Result run(String option) throws Exception {
        return ServerCommand.run(dataDir, option);
    }
}
