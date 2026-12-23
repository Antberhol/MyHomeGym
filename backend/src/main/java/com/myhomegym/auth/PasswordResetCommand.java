package com.myhomegym.auth;

import static com.myhomegym.common.ConsoleCommand.text;

import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import com.myhomegym.MyHomeGymApplication;
import com.myhomegym.common.ConsoleCommand;
import com.myhomegym.common.ConsoleCommand.Refusal;

/**
 * {@code java -jar myhomegym.jar --reset-password=usuario}: da una contraseña nueva a quien ha olvidado la suya
 * y termina sin llegar a servir la app. Es una orden y no un endpoint para que solo pueda usarla quien tiene
 * acceso al ordenador del servidor, que ya podía leer la base de datos. Ver ADR-0007.
 */
public final class PasswordResetCommand {

    private static final String OPTION = "--reset-password";

    private PasswordResetCommand() {
    }

    public static boolean isIn(String[] args) {
        return ConsoleCommand.isIn(args, OPTION);
    }

    /** Devuelve el código de salida: 0 si ha cambiado la contraseña, 1 si no ha cambiado nada. */
    public static int run(String[] args) {
        return ConsoleCommand.run(MyHomeGymApplication.class, args, (app, quiet) -> {
            app.addInitializers(context -> prepare(context.getEnvironment()));
            try (ConfigurableApplicationContext context = app.run(quiet)) {
                return reset(context.getBean(AccountService.class), ConsoleCommand.valueOf(args, OPTION));
            }
        });
    }

    private static String reset(AccountService accounts, String username) {
        Optional<String> password = accounts.resetPassword(username);
        if (password.isEmpty()) {
            throw new Refusal(unknownAccount(username, accounts.usernames()));
        }
        return text("""
                Contraseña nueva de %s: %s

                No se volverá a mostrar. Arranca MyHomeGym como siempre, entra con ella y cámbiala en Configuración.
                Se ha cerrado la sesión de esta cuenta en todos los dispositivos.""", """
                New password for %s: %s

                It won't be shown again. Start MyHomeGym as usual, sign in with it and change it in Settings.
                This account has been signed out on every device.""").formatted(username, password.get());
    }

    private static String unknownAccount(String username, List<String> existing) {
        String problem = username.isEmpty()
                ? text("Falta el nombre de la cuenta: ", "The account name is missing: ") + OPTION
                        + text("=usuario", "=username")
                : text("No hay ninguna cuenta con el nombre «%s».", "There's no account called \"%s\".")
                        .formatted(username);
        String accounts = existing.isEmpty()
                ? text("Todavía no se ha creado ninguna cuenta.", "No account has been created yet.")
                : text("Cuentas que existen: ", "Existing accounts: ") + String.join(", ", existing);
        return problem + System.lineSeparator() + accounts;
    }

    /** Comprueba los datos antes de arrancar nada, y evita que la app se abra al resto de la red mientras tanto. */
    private static void prepare(ConfigurableEnvironment environment) {
        String url = environment.getRequiredProperty("spring.datasource.url");
        try {
            // IFEXISTS: en una carpeta equivocada, H2 crearía una base de datos vacía.
            DriverManager.getConnection(url + ";IFEXISTS=TRUE", environment.getProperty("spring.datasource.username"),
                    environment.getProperty("spring.datasource.password")).close();
        } catch (SQLException e) {
            throw switch (e.getErrorCode()) {
                case ConsoleCommand.DATABASE_IN_USE -> ConsoleCommand.appIsRunning();
                case ConsoleCommand.DATABASE_NOT_FOUND -> new Refusal(text(
                        "No hay datos de MyHomeGym en %s. Ejecuta la orden desde la carpeta en la que arrancas la app.",
                        "There's no MyHomeGym data in %s. Run this from the folder where you start the app.")
                        .formatted(Path.of(environment.getRequiredProperty("app.data-dir")).toAbsolutePath().normalize()));
                default -> new Refusal(
                        text("No se puede abrir la base de datos: ", "The database can't be opened: ") + e.getMessage());
            };
        }
        environment.getPropertySources().addFirst(new MapPropertySource("resetPassword",
                Map.of("server.port", -1, "server.address", "127.0.0.1")));
    }
}
