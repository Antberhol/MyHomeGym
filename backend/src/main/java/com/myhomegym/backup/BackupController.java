package com.myhomegym.backup;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.myhomegym.common.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/data")
public class BackupController {

    private final BackupService service;
    private final AutoBackup autoBackup;

    public BackupController(BackupService service, AutoBackup autoBackup) {
        this.service = service;
        this.autoBackup = autoBackup;
    }

    @GetMapping("/export")
    public BackupData export(@AuthenticationPrincipal Jwt jwt) {
        return service.export(CurrentUser.id(jwt));
    }

    @PostMapping("/import")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void importAll(@Valid @RequestBody BackupData data, @AuthenticationPrincipal Jwt jwt) {
        service.replaceAll(CurrentUser.id(jwt), data);
    }

    /** Añade lo que falta de una copia sin borrar nada. Devuelve cuántos registros ha añadido y saltado. */
    @PostMapping("/merge")
    public BackupService.MergeResult merge(@Valid @RequestBody BackupData data, @AuthenticationPrincipal Jwt jwt) {
        return service.merge(CurrentUser.id(jwt), data);
    }

    /** Guarda los entrenos de otra app, con sus récords, en una sola transacción. */
    @PostMapping("/import-workouts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void importWorkouts(@Valid @RequestBody WorkoutImport data, @AuthenticationPrincipal Jwt jwt) {
        service.importWorkouts(CurrentUser.id(jwt), data);
    }

    /** Cómo van las copias automáticas del servidor. */
    @GetMapping("/auto-backup")
    public AutoBackup.Status autoBackup() {
        return autoBackup.status();
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@AuthenticationPrincipal Jwt jwt) {
        service.clearAll(CurrentUser.id(jwt));
    }
}
