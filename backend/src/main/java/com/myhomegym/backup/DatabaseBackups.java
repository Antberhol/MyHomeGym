package com.myhomegym.backup;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * La carpeta de copias de la base de datos: una por día, {@code myhomegym-2026-12-23.zip}. Dentro va el SQL que
 * la reconstruye entera, y no una copia del fichero: así, una base de datos dañada hace fallar la copia en vez
 * de copiarse con el daño, y una copia vieja se puede abrir con una versión nueva de H2 (ADR-0009).
 */
public final class DatabaseBackups {

    private static final Pattern NAME = Pattern.compile("myhomegym-(\\d{4}-\\d{2}-\\d{2})\\.zip");
    /** El nivel SNAPSHOT de H2, que JDBC no tiene: toda la copia ve los datos del mismo instante. */
    private static final int SNAPSHOT = 6;

    private final Path dir;

    public DatabaseBackups(Path dir) {
        this.dir = dir.toAbsolutePath().normalize();
    }

    public Path dir() {
        return dir;
    }

    /** Los días de los que hay copia, el más reciente primero. */
    public List<LocalDate> dates() throws IOException {
        if (Files.notExists(dir)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(dir)) {
            return files.map(DatabaseBackups::dateOf).filter(Objects::nonNull).sorted(Comparator.reverseOrder()).toList();
        }
    }

    /**
     * Copia la base de datos y borra las copias que pasan de {@code keep}. Se escribe con otro nombre hasta que
     * está completa, y las viejas solo se borran después: si algo falla, siguen todas.
     */
    public void create(Connection connection, LocalDate day, int keep) throws IOException, SQLException {
        Files.createDirectories(dir);
        Path unfinished = dir.resolve("myhomegym-" + day + ".tmp");
        try {
            connection.setAutoCommit(false);
            connection.setTransactionIsolation(SNAPSHOT);
            run(connection, "SCRIPT TO ? COMPRESSION ZIP", unfinished);
            connection.commit();
            Files.move(unfinished, file(day), StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(unfinished);
        }
        for (LocalDate old : dates().stream().skip(keep).toList()) {
            Files.delete(file(old));
        }
    }

    /** Reconstruye una copia en una base de datos vacía. */
    public void load(Connection connection, LocalDate day) throws SQLException {
        run(connection, "RUNSCRIPT FROM ? COMPRESSION ZIP", file(day));
    }

    private Path file(LocalDate day) {
        return dir.resolve("myhomegym-" + day + ".zip");
    }

    private static void run(Connection connection, String sql, Path file) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, file.toString());
            statement.execute();
        }
    }

    private static LocalDate dateOf(Path file) {
        Matcher name = NAME.matcher(file.getFileName().toString());
        try {
            return name.matches() ? LocalDate.parse(name.group(1)) : null;
        } catch (DateTimeParseException notADay) {
            return null;
        }
    }
}
