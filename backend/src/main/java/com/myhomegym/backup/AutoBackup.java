package com.myhomegym.backup;

import java.io.IOException;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.myhomegym.config.AppProperties;

/**
 * Hace una copia de la base de datos cada día que el servidor está encendido (FR-6.13). No va a una hora fija
 * porque es un ordenador de casa, que a esa hora puede estar apagado: mira cada hora si falta la de hoy.
 */
@Component
@EnableScheduling
public class AutoBackup {

    private static final Logger log = LoggerFactory.getLogger(AutoBackup.class);

    /**
     * @param enabled si se hacen copias
     * @param last    día de la última que se conserva, o null si no hay ninguna
     * @param failed  si el último intento ha fallado
     */
    public record Status(boolean enabled, LocalDate last, boolean failed) {
    }

    private final DataSource dataSource;
    private final DatabaseBackups backups;
    private final int keep;
    private volatile boolean failed;

    public AutoBackup(DataSource dataSource, AppProperties properties) {
        this.dataSource = dataSource;
        this.backups = new DatabaseBackups(properties.backup().dir());
        this.keep = properties.backup().keep();
    }

    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1H")
    public void runIfDue() {
        LocalDate today = LocalDate.now();
        if (keep <= 0) {
            return;
        }
        try {
            if (!backups.dates().contains(today)) {
                try (Connection connection = dataSource.getConnection()) {
                    backups.create(connection, today, keep);
                }
                log.info("Copia automática guardada en {}", backups.dir());
            }
            failed = false;
        } catch (IOException | SQLException | RuntimeException e) {
            // La app sigue funcionando sin copia, pero hay que enterarse: Configuración lo enseña.
            failed = true;
            log.error("No se ha podido hacer la copia automática en {}. Si el disco está bien, la base de datos "
                    + "puede estar dañada: se arregla con --restore-backup", backups.dir(), e);
        }
    }

    public Status status() {
        LocalDate last = null;
        boolean unreadable = false;
        if (keep > 0) {
            try {
                last = backups.dates().stream().findFirst().orElse(null);
            } catch (IOException e) {
                unreadable = true;
            }
        }
        return new Status(keep > 0, last, failed || unreadable);
    }
}
