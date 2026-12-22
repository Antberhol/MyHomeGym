package com.myhomegym.backup;

import java.util.List;

import com.myhomegym.domain.BodyMeasurement;
import com.myhomegym.domain.CustomExercise;
import com.myhomegym.domain.ExerciseNote;
import com.myhomegym.domain.NotificationSettings;
import com.myhomegym.domain.PerformedSet;
import com.myhomegym.domain.PersonalRecord;
import com.myhomegym.domain.Profile;
import com.myhomegym.domain.Routine;
import com.myhomegym.domain.RoutineExercise;
import com.myhomegym.domain.RoutineFolder;
import com.myhomegym.domain.Training;

import jakarta.validation.constraints.NotNull;

/**
 * Copia de seguridad completa de un usuario. Los nombres de campo coinciden con el formato
 * de exportación JSON que ya usaba la app, para que los ficheros antiguos se puedan importar.
 */
public record BackupData(
        List<@NotNull Profile> userProfile,
        List<@NotNull CustomExercise> ejerciciosCatalogo,
        List<@NotNull Routine> rutinas,
        List<@NotNull RoutineFolder> rutinaCarpetas,
        List<@NotNull RoutineExercise> rutinaEjercicios,
        List<@NotNull Training> entrenamientosRegistrados,
        List<@NotNull PerformedSet> ejerciciosRealizados,
        List<@NotNull BodyMeasurement> medidasCorporalesHistorico,
        List<@NotNull PersonalRecord> prs,
        List<@NotNull NotificationSettings> notificationSettings,
        List<@NotNull ExerciseNote> notasEjercicios) {
}
