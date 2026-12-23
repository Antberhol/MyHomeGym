package com.myhomegym.backup;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.context.ConfigurableApplicationContext;

import com.myhomegym.ServerCommand;
import com.myhomegym.auth.AuthDtos.RegisterRequest;
import com.myhomegym.auth.AuthService;

/** Cuándo se hace la copia y qué ve la app (FR-6.13, RN-6.21, RN-6.23). */
class AutoBackupTest {

    @TempDir
    Path dataDir;

    private static String status(ConfigurableApplicationContext app, String token) throws Exception {
        String port = app.getEnvironment().getProperty("local.server.port");
        HttpRequest.Builder request = HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/api/data/auto-backup"));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        var response = HttpClient.newHttpClient().send(request.build(), BodyHandlers.ofString());
        return response.statusCode() + " " + response.body();
    }

    @Test
    void makesOneADayAndTellsTheAppHowItWent() throws Exception {
        Path dir = dataDir.resolve("en-otro-disco");
        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir, "--app.backup.dir=" + dir)) {
            String token = app.getBean(AuthService.class)
                    .register(new RegisterRequest("ana", "contrasena-segura", null)).response().accessToken();
            assertThat(status(app, null)).startsWith("401");
            assertThat(status(app, token)).isEqualTo("200 {\"enabled\":true,\"failed\":false}");

            AutoBackup backup = app.getBean(AutoBackup.class);
            backup.runIfDue();
            Path today = dir.resolve("myhomegym-" + LocalDate.now() + ".zip");
            byte[] first = Files.readAllBytes(today);
            assertThat(status(app, token))
                    .isEqualTo("200 {\"enabled\":true,\"last\":\"" + LocalDate.now() + "\",\"failed\":false}");

            app.getBean(AuthService.class).register(new RegisterRequest("luis", "contrasena-segura", null));
            backup.runIfDue();
            assertThat(Files.readAllBytes(today)).isEqualTo(first);

            // Si la carpeta deja de estar (un disco desconectado), la app sigue funcionando y lo cuenta.
            Files.delete(today);
            Files.delete(dir);
            Files.writeString(dir, "ya no es una carpeta");
            backup.runIfDue();
            assertThat(status(app, token)).isEqualTo("200 {\"enabled\":true,\"failed\":true}");
        }
    }

    @Test
    void canBeTurnedOff() throws Exception {
        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir, "--app.backup.keep=0")) {
            app.getBean(AutoBackup.class).runIfDue();
            assertThat(dataDir.resolve("backups")).doesNotExist();
            assertThat(app.getBean(AutoBackup.class).status()).isEqualTo(new AutoBackup.Status(false, null, false));
        }
    }

    @Test
    void theFolderIsInsideTheDataOneByDefault() throws Exception {
        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir)) {
            app.getBean(AutoBackup.class).runIfDue();
        }
        assertThat(new DatabaseBackups(dataDir.resolve("backups")).dates()).isEqualTo(List.of(LocalDate.now()));
    }
}
