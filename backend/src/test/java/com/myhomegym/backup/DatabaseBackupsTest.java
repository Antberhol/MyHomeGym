package com.myhomegym.backup;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** Las copias del servidor, con una base de datos H2 en disco (RN-6.21, RN-6.22). */
class DatabaseBackupsTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 23);

    @TempDir
    Path folder;

    private DatabaseBackups backups;

    @BeforeEach
    void setUp() {
        backups = new DatabaseBackups(folder.resolve("copias"));
    }

    private Connection open(String name) throws SQLException {
        return DriverManager.getConnection("jdbc:h2:file:" + folder.resolve(name), "sa", "");
    }

    private static void execute(Connection connection, String... statements) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            for (String sql : statements) {
                statement.execute(sql);
            }
        }
    }

    private static long count(Connection connection, String query) throws SQLException {
        try (Statement statement = connection.createStatement(); ResultSet result = statement.executeQuery(query)) {
            result.next();
            return result.getLong(1);
        }
    }

    @Test
    void aBackupMadeWhileSomeoneIsSavingNeverHoldsHalfAWorkout() throws Exception {
        try (Connection server = open("viva"); Connection saving = open("viva")) {
            // La serie se guarda antes que su entreno y las tablas se copian por orden alfabético.
            execute(server, "CREATE TABLE a_entreno(id INT PRIMARY KEY)", "CREATE TABLE b_serie(id INT PRIMARY KEY)");
            saving.setAutoCommit(false);
            for (int id = 0; id < 5000; id++) {
                execute(saving, "INSERT INTO b_serie VALUES(" + id + ")", "INSERT INTO a_entreno VALUES(" + id + ")");
            }
            saving.commit();

            AtomicBoolean stop = new AtomicBoolean();
            CompletableFuture<Void> user = CompletableFuture.runAsync(() -> {
                try {
                    for (int id = 5000; !stop.get(); id++) {
                        execute(saving, "INSERT INTO b_serie VALUES(" + id + ")",
                                "INSERT INTO a_entreno VALUES(" + id + ")");
                        saving.commit();
                    }
                } catch (SQLException e) {
                    throw new IllegalStateException(e);
                }
            });
            for (int day = 0; day < 5; day++) {
                backups.create(server, TODAY.plusDays(day), 7);
            }
            stop.set(true);
            user.join();
        }

        for (LocalDate day : backups.dates()) {
            try (Connection copy = open("copia-" + day)) {
                backups.load(copy, day);
                assertThat(count(copy, "SELECT COUNT(*) FROM b_serie")).isGreaterThanOrEqualTo(5000)
                        .isEqualTo(count(copy, "SELECT COUNT(*) FROM a_entreno"));
            }
        }
    }

    @Test
    void keepsTheNewestOnesAndNeverTouchesOtherFiles() throws Exception {
        Path dir = Files.createDirectories(folder.resolve("copias"));
        for (int days = 1; days <= 9; days++) {
            Files.writeString(dir.resolve("myhomegym-" + TODAY.minusDays(days) + ".zip"), "antigua");
        }
        Files.writeString(dir.resolve("mis-fotos.zip"), "no es una copia");
        Files.writeString(dir.resolve("myhomegym-2026-02-31.zip"), "ese día no existe");

        try (Connection server = open("viva")) {
            execute(server, "CREATE TABLE a(id INT)");
            backups.create(server, TODAY, 3);
        }

        assertThat(backups.dates()).containsExactly(TODAY, TODAY.minusDays(1), TODAY.minusDays(2));
        assertThat(dir.resolve("mis-fotos.zip")).exists();
        assertThat(dir.resolve("myhomegym-2026-02-31.zip")).exists();
    }

    @Test
    void aDamagedDatabaseFailsAndTheGoodBackupsStay() throws Exception {
        try (Connection server = open("viva")) {
            execute(server, "CREATE TABLE a(id INT PRIMARY KEY, texto VARCHAR)",
                    "INSERT INTO a SELECT x, RANDOM_UUID() FROM SYSTEM_RANGE(1, 20000)");
            backups.create(server, TODAY.minusDays(1), 1);
        }
        Path file = folder.resolve("viva.mv.db");
        byte[] bytes = Files.readAllBytes(file);
        Arrays.fill(bytes, bytes.length / 4, bytes.length * 3 / 4, (byte) 0);
        Files.write(file, bytes);

        // H2 la abre sin quejarse: el fallo solo se ve al leer los datos.
        Connection damaged = open("viva");
        assertThatThrownBy(() -> backups.create(damaged, TODAY, 1)).isInstanceOf(SQLException.class);

        assertThat(backups.dates()).containsExactly(TODAY.minusDays(1));
        try (var files = Files.list(folder.resolve("copias"))) {
            assertThat(files.toList()).hasSize(1);
        }
    }

    @Test
    void aFolderThatDoesNotExistYetHasNoBackups() throws Exception {
        assertThat(backups.dates()).isEqualTo(List.of());
    }
}
