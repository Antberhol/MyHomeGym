package com.myhomegym;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import com.myhomegym.backup.BackupData;
import com.myhomegym.backup.BackupService;
import com.myhomegym.domain.PerformedSet;
import com.myhomegym.domain.Profile;

import jakarta.persistence.EntityManagerFactory;

/** Fusionar una copia grande no puede hacer consultas por cada registro (RNF-5.06). */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@ActiveProfiles("test")
class BackupMergeTest {

    private static final long OWNER = 9_001L;

    @Autowired
    BackupService backups;

    @Autowired
    EntityManagerFactory entityManagerFactory;

    private static PerformedSet set(String id) {
        PerformedSet set = new PerformedSet();
        set.setId(id);
        set.setEntrenamientoId("t1");
        set.setEjercicioId("Pullups");
        set.setRepeticionesRealizadas(8);
        set.setPesoUtilizado(50.0);
        set.setFecha("2026-11-16T10:00:00Z");
        return set;
    }

    private static BackupData withSets(List<PerformedSet> sets) {
        return new BackupData(null, null, null, null, null, null, sets, null, null, null, null);
    }

    @Test
    void mergingThousandsOfSetsTakesAHandfulOfQueries() {
        List<String> ids = IntStream.range(0, 3_000).mapToObj(i -> UUID.randomUUID().toString()).toList();
        Statistics stats = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();

        stats.clear();
        var first = backups.merge(OWNER, withSets(ids.stream().map(BackupMergeTest::set).toList()));
        assertThat(first).isEqualTo(new BackupService.MergeResult(3_000, 0));
        assertThat(stats.getQueryExecutionCount()).isLessThanOrEqualTo(10);
        assertThat(stats.getEntityLoadCount()).isZero();

        // La misma copia otra vez no añade nada.
        var second = backups.merge(OWNER, withSets(ids.stream().map(BackupMergeTest::set).toList()));
        assertThat(second).isEqualTo(new BackupService.MergeResult(0, 3_000));
    }

    @Test
    void anIdRepeatedInsideTheFileCountsOnce() {
        String id = UUID.randomUUID().toString();
        var result = backups.merge(OWNER + 1, withSets(List.of(set(id), set(id))));
        assertThat(result).isEqualTo(new BackupService.MergeResult(1, 1));
    }

    @Test
    void importingOverTheSameDataReplacesIt() {
        String profileId = UUID.randomUUID().toString();
        long owner = OWNER + 2;
        for (double weight : new double[] { 80, 82 }) {
            Profile profile = new Profile();
            profile.setId(profileId);
            profile.setPesoCorporal(weight);
            profile.setAltura(178.0);
            backups.replaceAll(owner, new BackupData(List.of(profile), null, null, null, null, null,
                    List.of(set("serie-" + profileId)), null, null, null, null));
        }
        BackupData saved = backups.export(owner);
        assertThat(saved.userProfile()).singleElement().extracting(Profile::getPesoCorporal).isEqualTo(82.0);
        assertThat(saved.ejerciciosRealizados()).hasSize(1);
    }
}
