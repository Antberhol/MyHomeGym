package com.myhomegym.auth;

import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import com.myhomegym.MyHomeGymApplication;

/**
 * {@code java -jar myhomegym.jar --reset-password=usuario}: da una contraseña nueva a quien ha olvidado la suya
 * y termina sin llegar a servir la app. Es una orden y no un endpoint para que solo pueda usarla quien tiene
 * acceso al ordenador del servidor, que ya podía leer la base de datos. Ver ADR-0007.
 */
public final class PasswordResetCommand {

    private static final String OPTION = "--reset-password";
    // Códigos de error de H2: fichero abierto por otro proceso, y base de datos que no existe.
    private static final int DATABASE_IN_USE = 90020;
    private static final int DATABASE_NOT_FOUND = 90146;

    /** Un motivo para no seguir, ya escrito para quien lo va a leer. */
    private static final class Refusal extends RuntimeException {
        Refusal(String message) {
            super(message);
        }
    }

    private PasswordResetCommand() {
    }

    public static boolean isIn(String[] args) {
        return Arrays.stream(args).anyMatch(arg -> arg.equals(OPTION) || arg.startsWith(OPTION + "="));
    }

    /** Devuelve el código de salida: 0 si ha cambiado la contraseña, 1 si no ha cambiado nada. */
    public static int run(String[] args) {
        SpringApplication app = new SpringApplication(MyHomeGymApplication.class);
        app.setBannerMode(Banner.Mode.OFF);
        app.addInitializers(context -> prepare(context.getEnvironment()));
        // Sin registros: lo único que se lee en la consola es el resultado o el motivo del fallo.
        String[] quiet = Stream.concat(Arrays.stream(args), Stream.of("--logging.level.root=OFF")).toArray(String[]::new);
        try (ConfigurableApplicationContext context = app.run(quiet)) {
            System.out.println(reset(context.getBean(AccountService.class), usernameIn(args)));
            return 0;
        } catch (RuntimeException failure) {
            System.err.println(failure instanceof Refusal ? failure.getMessage()
                    : text("No se ha podido cambiar la contraseña: ", "The password couldn't be changed: ") + failure);
            return 1;
        }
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
            throw new Refusal(switch (e.getErrorCode()) {
                case DATABASE_IN_USE -> text(
                        "MyHomeGym está en marcha. Párala antes de cambiar la contraseña y vuelve a intentarlo.",
                        "MyHomeGym is running. Stop it before resetting the password and try again.");
                case DATABASE_NOT_FOUND -> text(
                        "No hay datos de MyHomeGym en %s. Ejecuta la orden desde la carpeta en la que arrancas la app.",
                        "There's no MyHomeGym data in %s. Run this from the folder where you start the app.")
                        .formatted(Path.of(environment.getRequiredProperty("app.data-dir")).toAbsolutePath().normalize());
                default -> text("No se puede abrir la base de datos: ", "The database can't be opened: ") + e.getMessage();
            });
        }
        environment.getPropertySources().addFirst(new MapPropertySource("resetPassword",
                Map.of("server.port", -1, "server.address", "127.0.0.1")));
    }

    private static String usernameIn(String[] args) {
        return Arrays.stream(args).filter(arg -> arg.startsWith(OPTION + "="))
                .map(arg -> arg.substring(OPTION.length() + 1).trim()).findFirst().orElse("");
    }

    /** La consola no sabe qué idioma se ha elegido en la app: se usa el del sistema. */
    private static String text(String spanish, String english) {
        return Locale.getDefault().getLanguage().equals("es") ? spanish : english;
    }
}
