package com.myhomegym.backup;

import static com.myhomegym.common.ConsoleCommand.text;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.boot.WebApplicationType;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;

import com.myhomegym.common.ConsoleCommand;
import com.myhomegym.common.ConsoleCommand.Refusal;

/**
 * {@code java -jar myhomegym.jar --restore-backup=2026-12-23}: vuelve a la copia automática de ese día y termina.
 * Solo lee la configuración, sin arrancar la app: tiene que funcionar justo cuando la base de datos está rota.
 * Lo que había no se borra, se aparta con otro nombre (RN-6.24). Ver ADR-0009.
 */
public final class RestoreBackupCommand {

    private static final String OPTION = "--restore-backup";
    private static final Pattern FILE_URL = Pattern.compile("jdbc:h2:file:([^;]+).*");
    private static final String EXTENSION = ".mv.db";

    /** Para leer application.yml sin arrancar nada más. */
    private static final class OnlySettings {
    }

    private RestoreBackupCommand() {
    }

    public static boolean isIn(String[] args) {
        return ConsoleCommand.isIn(args, OPTION);
    }

    public static int run(String[] args) {
        return ConsoleCommand.run(OnlySettings.class, args, (app, quiet) -> {
            app.setWebApplicationType(WebApplicationType.NONE);
            try (ConfigurableApplicationContext context = app.run(quiet)) {
                return restore(context.getEnvironment(), ConsoleCommand.valueOf(args, OPTION));
            }
        });
    }

    private static String restore(Environment settings, String day) throws IOException {
        DatabaseBackups backups = new DatabaseBackups(Path.of(settings.getRequiredProperty("app.backup.dir")));
        LocalDate date = choose(backups, day);

        Matcher url = FILE_URL.matcher(settings.getRequiredProperty("spring.datasource.url"));
        if (!url.matches()) {
            throw new Refusal(text("Solo se puede restaurar una base de datos H2 en un fichero.",
                    "Only an H2 database in a file can be restored."));
        }
        Path database = Path.of(url.group(1)).toAbsolutePath().normalize();
        String user = settings.getProperty("spring.datasource.username");
        String password = settings.getProperty("spring.datasource.password");
        requireStopped(database, user, password);

        // Se reconstruye aparte: hasta que está entera no se toca la que hay.
        Path rebuilt = database.resolveSibling(database.getFileName() + "-restoring");
        Files.deleteIfExists(file(rebuilt));
        try {
            try (Connection connection = DriverManager.getConnection("jdbc:h2:file:" + rebuilt, user, password);
                    Statement statement = connection.createStatement()) {
                backups.load(connection, date);
                // Una sesión cerrada después de la copia, como la de un móvil perdido, no debe volver a abrirse.
                statement.execute("DELETE FROM refresh_tokens");
            } catch (SQLException e) {
                throw new Refusal(text("La copia del %s no se puede leer: %s. No se ha cambiado nada.",
                        "The backup from %s can't be read: %s. Nothing has changed.").formatted(date, e.getMessage()));
            }
            Path previous = setAside(database);
            try {
                Files.move(file(rebuilt), file(database));
            } catch (IOException e) {
                // Sin base de datos, la app arrancaría vacía: se deja la que había.
                if (previous != null) {
                    Files.move(previous, file(database));
                }
                throw e;
            }
            return text("""
                    Restaurada la copia del %s.%s
                    Arranca MyHomeGym como siempre. Habrá que volver a iniciar sesión en todos los dispositivos.""", """
                    Restored the backup from %s.%s
                    Start MyHomeGym as usual. Everyone will have to sign in again on every device.""")
                    .formatted(date, previous == null ? ""
                            : text(" Lo que había está en ", " What was there is in ") + previous);
        } finally {
            Files.deleteIfExists(file(rebuilt));
            Files.deleteIfExists(rebuilt.resolveSibling(rebuilt.getFileName() + ".trace.db"));
        }
    }

    private static LocalDate choose(DatabaseBackups backups, String day) throws IOException {
        List<LocalDate> dates = backups.dates();
        if (dates.isEmpty()) {
            throw new Refusal(text("No hay copias en %s. Ejecuta la orden desde la carpeta en la que arrancas la app.",
                    "There are no backups in %s. Run this from the folder where you start the app.")
                    .formatted(backups.dir()));
        }
        return dates.stream().filter(date -> date.toString().equals(day)).findFirst().orElseThrow(() -> {
            String problem = day.isEmpty()
                    ? text("Falta el día de la copia: ", "The backup's day is missing: ") + OPTION + "=" + dates.getFirst()
                    : text("No hay ninguna copia de «%s».", "There's no backup from \"%s\".").formatted(day);
            return new Refusal(problem + System.lineSeparator() + text("Copias que hay: ", "Available backups: ")
                    + dates.stream().map(LocalDate::toString).collect(Collectors.joining(", ")));
        });
    }

    /** Solo importa si otro proceso la tiene abierta. Que falte o esté dañada es el motivo para restaurar. */
    private static void requireStopped(Path database, String user, String password) {
        // En modo lectura, para no modificar un fichero dañado que quizá se pueda recuperar de otra forma.
        String url = "jdbc:h2:file:" + database + ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r";
        try {
            DriverManager.getConnection(url, user, password).close();
        } catch (SQLException e) {
            if (e.getErrorCode() == ConsoleCommand.DATABASE_IN_USE) {
                throw ConsoleCommand.appIsRunning();
            }
        }
    }

    private static Path setAside(Path database) throws IOException {
        if (Files.notExists(file(database))) {
            return null;
        }
        String now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd-HHmmss"));
        return Files.move(file(database),
                file(database.resolveSibling(database.getFileName() + "-before-restore-" + now)));
    }

    /** H2 añade la extensión al nombre de la base de datos. */
    private static Path file(Path database) {
        return database.resolveSibling(database.getFileName() + EXTENSION);
    }
}
