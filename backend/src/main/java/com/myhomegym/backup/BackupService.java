package com.myhomegym.backup;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.myhomegym.common.ApiException;
import com.myhomegym.common.OwnedEntity;
import com.myhomegym.common.OwnedRepository;
import com.myhomegym.domain.BodyMeasurementRepository;
import com.myhomegym.domain.CustomExercise;
import com.myhomegym.domain.CustomExerciseRepository;
import com.myhomegym.domain.ExerciseNoteRepository;
import com.myhomegym.domain.NotificationSettingsRepository;
import com.myhomegym.domain.PerformedSetRepository;
import com.myhomegym.domain.PersonalRecordRepository;
import com.myhomegym.domain.ProfileRepository;
import com.myhomegym.domain.RoutineExerciseRepository;
import com.myhomegym.domain.RoutineFolderRepository;
import com.myhomegym.domain.RoutineRepository;
import com.myhomegym.domain.TrainingRepository;

import jakarta.persistence.EntityManager;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;

@Service
public class BackupService {

    /** Ids por consulta al comprobar cuáles existen ya. */
    private static final int ID_CHUNK = 1_000;

    private final ProfileRepository profiles;
    private final CustomExerciseRepository exercises;
    private final RoutineRepository routines;
    private final RoutineFolderRepository folders;
    private final RoutineExerciseRepository routineExercises;
    private final TrainingRepository trainings;
    private final PerformedSetRepository sets;
    private final BodyMeasurementRepository measurements;
    private final PersonalRecordRepository records;
    private final NotificationSettingsRepository settings;
    private final ExerciseNoteRepository notes;
    private final Validator validator;
    private final EntityManager entityManager;

    public BackupService(ProfileRepository profiles, CustomExerciseRepository exercises, RoutineRepository routines,
            RoutineFolderRepository folders, RoutineExerciseRepository routineExercises, TrainingRepository trainings,
            PerformedSetRepository sets, BodyMeasurementRepository measurements, PersonalRecordRepository records,
            NotificationSettingsRepository settings, ExerciseNoteRepository notes, Validator validator,
            EntityManager entityManager) {
        this.profiles = profiles;
        this.exercises = exercises;
        this.routines = routines;
        this.folders = folders;
        this.routineExercises = routineExercises;
        this.trainings = trainings;
        this.sets = sets;
        this.measurements = measurements;
        this.records = records;
        this.settings = settings;
        this.notes = notes;
        this.validator = validator;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public BackupData export(Long ownerId) {
        return new BackupData(
                profiles.findAllByOwnerId(ownerId),
                exercises.findAllByOwnerId(ownerId),
                routines.findAllByOwnerId(ownerId),
                folders.findAllByOwnerId(ownerId),
                routineExercises.findAllByOwnerId(ownerId),
                trainings.findAllByOwnerId(ownerId),
                sets.findAllByOwnerId(ownerId),
                measurements.findAllByOwnerId(ownerId),
                records.findAllByOwnerId(ownerId),
                settings.findById(ownerId).map(List::of).orElse(List.of()),
                notes.findAllByOwnerId(ownerId));
    }

    /** Resultado de fusionar una copia: cuántos registros se han añadido y cuántos ya existían. */
    public record MergeResult(int imported, int skipped) {
    }

    /** Sustituye todos los datos del usuario por los de la copia. Si un registro no es válido, no se cambia nada. */
    @Transactional
    public void replaceAll(Long ownerId, BackupData data) {
        clearAll(ownerId);
        addMissing(ownerId, data);
        if (data.notificationSettings() != null && !data.notificationSettings().isEmpty()) {
            var s = data.notificationSettings().get(0);
            s.setOwnerId(ownerId);
            settings.save(s);
        }
    }

    /**
     * Añade a la cuenta lo que falta de la copia, sin borrar nada: los registros cuyo id ya existe se
     * saltan. El perfil es la excepción: se sustituye por el de la copia. Todo ocurre en una transacción:
     * si un registro no es válido, no se añade ninguno.
     */
    @Transactional
    public MergeResult merge(Long ownerId, BackupData data) {
        if (data.userProfile() != null && !data.userProfile().isEmpty()) {
            profiles.deleteAllByOwnerId(ownerId);
            profiles.flush();
        }
        return addMissing(ownerId, data);
    }

    /**
     * Añade entrenos de otra app y cambia los récords afectados. Al revés que en una copia, un id que ya existe
     * no se salta: significa que la importación se ha enviado dos veces, y seguir repetiría los récords (RN-6.20).
     */
    @Transactional
    public void importWorkouts(Long ownerId, WorkoutImport data) {
        Set<String> trainingIds = data.trainings().stream().map(OwnedEntity::getId).collect(Collectors.toSet());
        if (!data.sets().stream().allMatch(set -> trainingIds.contains(set.getEntrenamientoId()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Hay series que no son de estos entrenos");
        }
        Set<String> stale = Set.copyOf(data.records().remove());
        records.deleteAll(records.findAllByOwnerId(ownerId).stream().filter(r -> stale.contains(r.getId())).toList());
        records.flush();

        data.exercises().forEach(exercise -> exercise.setEsPersonalizado(true));
        MergeResult result = addMissing(ownerId, new BackupData(null, data.exercises(), null, null, null,
                data.trainings(), data.sets(), null, data.records().add(), null, null));
        if (result.skipped() > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_ID", "Estos entrenos ya se han importado");
        }
    }

    private MergeResult addMissing(Long ownerId, BackupData data) {
        int[] counts = { 0, 0 };
        importInto(profiles, data.userProfile(), ownerId, e -> { }, counts);
        // El catálogo base vive en el servidor: de la copia solo se importan los ejercicios propios.
        List<CustomExercise> all = data.ejerciciosCatalogo() == null ? List.of() : data.ejerciciosCatalogo();
        List<CustomExercise> custom = all.stream().filter(e -> Boolean.TRUE.equals(e.getEsPersonalizado())).toList();
        counts[1] += all.size() - custom.size();
        importInto(exercises, custom, ownerId, e -> e.setEsPersonalizado(true), counts);
        importInto(folders, data.rutinaCarpetas(), ownerId, e -> { }, counts);
        importInto(routines, data.rutinas(), ownerId, e -> { }, counts);
        importInto(routineExercises, data.rutinaEjercicios(), ownerId, e -> { }, counts);
        importInto(trainings, data.entrenamientosRegistrados(), ownerId, e -> { }, counts);
        importInto(sets, data.ejerciciosRealizados(), ownerId, e -> { }, counts);
        importInto(measurements, data.medidasCorporalesHistorico(), ownerId, e -> { }, counts);
        importInto(records, data.prs(), ownerId, e -> { }, counts);
        importInto(notes, data.notasEjercicios(), ownerId, e -> { }, counts);
        return new MergeResult(counts[0], counts[1]);
    }

    @Transactional
    public void clearAll(Long ownerId) {
        profiles.deleteAllByOwnerId(ownerId);
        exercises.deleteAllByOwnerId(ownerId);
        routines.deleteAllByOwnerId(ownerId);
        folders.deleteAllByOwnerId(ownerId);
        routineExercises.deleteAllByOwnerId(ownerId);
        trainings.deleteAllByOwnerId(ownerId);
        sets.deleteAllByOwnerId(ownerId);
        measurements.deleteAllByOwnerId(ownerId);
        records.deleteAllByOwnerId(ownerId);
        settings.deleteById(ownerId);
        notes.deleteAllByOwnerId(ownerId);
    }

    /**
     * Guarda los registros cuyo id no existe todavía. counts[0] = añadidos, counts[1] = saltados.
     * Los ids se comprueban por bloques y se inserta con {@code persist}: preguntar uno a uno hacía que
     * Hibernate revisara todo lo pendiente en cada consulta, y el tiempo crecía con el cuadrado (ADR-0005).
     */
    private <E extends OwnedEntity> void importInto(OwnedRepository<E> repo, List<E> items, Long ownerId,
            Consumer<E> fix, int[] counts) {
        if (items == null) {
            return;
        }
        Set<String> taken = existingIds(repo, items);
        for (E item : items) {
            // Sin id, con un id que ya existe (propio o de otro usuario) o repetido en la copia: se salta.
            if (item.getId() == null || item.getId().isBlank() || !taken.add(item.getId())) {
                counts[1]++;
                continue;
            }
            item.setOwnerId(ownerId);
            fix.accept(item);
            Set<ConstraintViolation<E>> violations = validator.validate(item);
            if (!violations.isEmpty()) {
                throw new ConstraintViolationException(violations);
            }
            entityManager.persist(item);
            counts[0]++;
        }
    }

    private static <E extends OwnedEntity> Set<String> existingIds(OwnedRepository<E> repo, List<E> items) {
        List<String> ids = items.stream().map(OwnedEntity::getId).filter(Objects::nonNull).distinct().toList();
        Set<String> existing = new HashSet<>();
        for (int from = 0; from < ids.size(); from += ID_CHUNK) {
            existing.addAll(repo.findExistingIds(ids.subList(from, Math.min(ids.size(), from + ID_CHUNK))));
        }
        return existing;
    }
}
