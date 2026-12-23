package com.myhomegym.backup;

import java.util.List;

import com.myhomegym.domain.CustomExercise;
import com.myhomegym.domain.PerformedSet;
import com.myhomegym.domain.Training;
import com.myhomegym.domain.TrainingCorrectionController.RecordChanges;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * Entrenos traídos de otra app (FR-6.12): los ejercicios que hay que crear, las sesiones con sus series y los
 * récords que cambian. La app ya ha leído el fichero y ha quitado los entrenos que se importaron antes.
 */
public record WorkoutImport(
        @NotNull List<@NotNull CustomExercise> exercises,
        @NotNull List<@NotNull Training> trainings,
        @NotNull List<@NotNull PerformedSet> sets,
        @NotNull @Valid RecordChanges records) {
}
