package com.myhomegym.backup;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.context.ConfigurableApplicationContext;

import com.myhomegym.ServerCommand;
import com.myhomegym.ServerCommand.Result;
import com.myhomegym.auth.AuthDtos.LoginRequest;
import com.myhomegym.auth.AuthDtos.RegisterRequest;
import com.myhomegym.auth.AuthService;
import com.myhomegym.common.ApiException;

/** Volver a una copia del servidor (FR-6.14, RN-6.24, RN-6.25). La orden se ejecuta en otro proceso. */
class RestoreBackupCommandTest {

    private static final String PASSWORD = "contrasena-segura";
    private static final String TODAY = LocalDate.now().toString();

    @TempDir
    Path dataDir;

    private Path database() {
        return dataDir.resolve("myhomegym.mv.db");
    }

    private List<Path> setAside() throws Exception {
        try (var files = Files.list(dataDir)) {
            return files.filter(file -> file.getFileName().toString().startsWith("myhomegym-before-restore-")).toList();
        }
    }

    /** Deja una copia de hoy con la cuenta de ana y después crea la de luis. Devuelve la sesión de ana. */
    private String serverWithABackup() {
        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir)) {
            AuthService auth = app.getBean(AuthService.class);
            String session = auth.register(new RegisterRequest("ana", PASSWORD, null)).refreshToken();
            app.getBean(AutoBackup.class).runIfDue();
            auth.register(new RegisterRequest("luis", PASSWORD, null));
            return session;
        }
    }

    @Test
    void goesBackToTheBackupAndKeepsWhatWasThere() throws Exception {
        String session = serverWithABackup();

        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir)) {
            Result busy = ServerCommand.run(dataDir, "--restore-backup=" + TODAY);
            assertThat(busy.exitCode()).isEqualTo(1);
            assertThat(busy.output()).contains("en marcha").doesNotContain("Exception");
            app.getBean(AuthService.class).login(new LoginRequest("luis", PASSWORD));
        }

        Result restored = ServerCommand.run(dataDir, "--restore-backup=" + TODAY);
        assertThat(restored.exitCode()).as(restored.output()).isZero();
        assertThat(setAside()).hasSize(1);
        assertThat(restored.output()).contains(TODAY, setAside().getFirst().getFileName().toString());

        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir)) {
            AuthService auth = app.getBean(AuthService.class);
            auth.login(new LoginRequest("ana", PASSWORD));
            assertThatThrownBy(() -> auth.login(new LoginRequest("luis", PASSWORD))).isInstanceOf(ApiException.class);
            // Una sesión que se cerró después de la copia no puede volver a abrirse con ella.
            assertThatThrownBy(() -> auth.refresh(session)).isInstanceOf(ApiException.class);
        }
    }

    @Test
    void worksWhenTheDatabaseIsDamagedOrGone() throws Exception {
        serverWithABackup();
        byte[] bytes = Files.readAllBytes(database());
        Arrays.fill(bytes, (byte) 0);
        Files.write(database(), bytes);

        Result damaged = ServerCommand.run(dataDir, "--restore-backup=" + TODAY);
        assertThat(damaged.exitCode()).as(damaged.output()).isZero();
        assertThat(setAside()).hasSize(1);
        assertThat(Files.readAllBytes(setAside().getFirst())).isEqualTo(bytes);

        Files.delete(database());
        Result gone = ServerCommand.run(dataDir, "--restore-backup=" + TODAY);
        assertThat(gone.exitCode()).as(gone.output()).isZero();
        try (ConfigurableApplicationContext app = ServerCommand.startServer(dataDir)) {
            app.getBean(AuthService.class).login(new LoginRequest("ana", PASSWORD));
        }
    }

    @Test
    void anythingWrongExplainsItAndChangesNothing() throws Exception {
        Result none = ServerCommand.run(dataDir, "--restore-backup=" + TODAY);
        assertThat(none.exitCode()).isEqualTo(1);
        assertThat(none.output()).contains(dataDir.resolve("backups").toString()).doesNotContain("Exception");

        serverWithABackup();
        Files.writeString(dataDir.resolve("backups/myhomegym-2020-01-01.zip"), "esto no es un zip");
        byte[] before = Files.readAllBytes(database());

        for (String option : List.of("--restore-backup", "--restore-backup=ayer", "--restore-backup=2019-05-05")) {
            Result result = ServerCommand.run(dataDir, option);
            assertThat(result.exitCode()).as(option).isEqualTo(1);
            assertThat(result.output()).as(option).contains(TODAY, "2020-01-01").doesNotContain("Exception");
        }
        Result broken = ServerCommand.run(dataDir, "--restore-backup=2020-01-01");
        assertThat(broken.exitCode()).isEqualTo(1);
        assertThat(broken.output()).contains("No se ha cambiado nada");

        assertThat(Files.readAllBytes(database())).isEqualTo(before);
        assertThat(setAside()).isEmpty();
        try (var files = Files.list(dataDir)) {
            assertThat(files.map(file -> file.getFileName().toString()).filter(name -> name.contains("restor")))
                    .isEmpty();
        }
    }
}
