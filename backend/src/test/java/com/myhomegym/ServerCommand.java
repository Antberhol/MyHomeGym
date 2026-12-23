package com.myhomegym;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;

/** Para probar las órdenes de consola: la app contra una base de datos en disco, y la orden en otro proceso. */
public final class ServerCommand {

    public record Result(int exitCode, String output) {
    }

    private ServerCommand() {
    }

    /** El servidor de verdad, en un puerto libre. */
    public static ConfigurableApplicationContext startServer(Path dataDir, String... args) {
        List<String> all = new ArrayList<>(List.of("--server.port=0", "--app.data-dir=" + dataDir,
                "--app.translation.provider=none"));
        all.addAll(List.of(args));
        return SpringApplication.run(MyHomeGymApplication.class, all.toArray(String[]::new));
    }

    /** Ejecuta la app como lo haría una persona, con el español como idioma del sistema, y espera a que termine. */
    public static Result run(Path dataDir, String... args) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>(List.of(
                Path.of(System.getProperty("java.home"), "bin", "java").toString(),
                "-Duser.language=es", "-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8",
                "-cp", System.getProperty("java.class.path"), MyHomeGymApplication.class.getName(),
                "--app.data-dir=" + dataDir));
        command.addAll(List.of(args));
        Path output = Files.createTempFile("server-command", ".txt");
        try {
            Process process = new ProcessBuilder(command).redirectErrorStream(true).redirectOutput(output.toFile()).start();
            if (!process.waitFor(60, TimeUnit.SECONDS)) {
                process.destroyForcibly().waitFor();
                throw new AssertionError("La orden no ha terminado:\n" + Files.readString(output));
            }
            return new Result(process.exitValue(), Files.readString(output, StandardCharsets.UTF_8));
        } finally {
            Files.delete(output);
        }
    }
}
