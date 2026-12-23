package com.myhomegym.common;

import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Stream;

import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;

/**
 * Lo común de las órdenes que se escriben al arrancar el {@code .jar} ({@code --orden=valor}) y terminan sin
 * servir la app. Existen para lo que solo debe poder hacer quien tiene el ordenador del servidor.
 */
public final class ConsoleCommand {

    /** Códigos de error de H2: fichero abierto por otro proceso, y base de datos que no existe. */
    public static final int DATABASE_IN_USE = 90020;
    public static final int DATABASE_NOT_FOUND = 90146;

    /** Un motivo para no seguir, ya escrito para quien lo va a leer. */
    public static final class Refusal extends RuntimeException {
        public Refusal(String message) {
            super(message);
        }
    }

    /** Hace el trabajo y devuelve lo que hay que contar. Si no se puede, lanza {@link Refusal}. */
    @FunctionalInterface
    public interface Work {
        String run(SpringApplication app, String[] args) throws Exception;
    }

    private ConsoleCommand() {
    }

    public static boolean isIn(String[] args, String option) {
        return Arrays.stream(args).anyMatch(arg -> arg.equals(option) || arg.startsWith(option + "="));
    }

    /** Lo que va detrás del igual, o vacío. */
    public static String valueOf(String[] args, String option) {
        return Arrays.stream(args).filter(arg -> arg.startsWith(option + "="))
                .map(arg -> arg.substring(option.length() + 1).trim()).findFirst().orElse("");
    }

    /**
     * Ejecuta el trabajo y devuelve el código de salida: 0 si se ha hecho, 1 si no ha cambiado nada. Sin
     * registros: lo único que se lee en la consola es el resultado o el motivo del fallo.
     */
    public static int run(Class<?> source, String[] args, Work work) {
        SpringApplication app = new SpringApplication(source);
        app.setBannerMode(Banner.Mode.OFF);
        String[] quiet = Stream.concat(Arrays.stream(args), Stream.of("--logging.level.root=OFF")).toArray(String[]::new);
        try {
            System.out.println(work.run(app, quiet));
            return 0;
        } catch (Refusal refusal) {
            System.err.println(refusal.getMessage());
        } catch (Exception failure) {
            System.err.println(text("No se ha podido completar: ", "It couldn't be completed: ") + failure);
        }
        return 1;
    }

    public static Refusal appIsRunning() {
        return new Refusal(text("MyHomeGym está en marcha. Párala y vuelve a intentarlo.",
                "MyHomeGym is running. Stop it and try again."));
    }

    /** La consola no sabe qué idioma se ha elegido en la app: se usa el del sistema. */
    public static String text(String spanish, String english) {
        return Locale.getDefault().getLanguage().equals("es") ? spanish : english;
    }
}
