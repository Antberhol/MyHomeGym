# 13. Trazabilidad

[← Índice de la ERS](../REQUISITOS_FUNCIONALES_Y_ACEPTACION.md)

Cuatro matrices: de los objetivos a los casos de uso, de los casos de uso a los requisitos funcionales, de los tests a lo que cubren, y la cobertura de cada regla de negocio y prueba de aceptación.

## 13.1 Objetivos × casos de uso

| Caso de uso | OBJ-01 | OBJ-02 | OBJ-03 | OBJ-04 | OBJ-05 | OBJ-06 | OBJ-07 | OBJ-08 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| CU-01 | ● |  |  |  |  |  | ● |  |
| CU-02 | ● |  |  |  |  |  | ● |  |
| CU-03 |  |  |  |  |  |  | ● |  |
| CU-04 | ● |  |  |  |  |  |  |  |
| CU-05 | ● |  |  |  | ● |  |  |  |
| CU-06 |  | ● |  |  |  |  |  |  |
| CU-07 |  | ● |  |  |  |  |  |  |
| CU-08 |  | ● |  |  |  |  |  |  |
| CU-09 |  | ● |  |  |  |  |  |  |
| CU-10 |  |  | ● | ● |  |  |  |  |
| CU-11 |  |  | ● |  |  |  |  |  |
| CU-12 |  |  | ● |  | ● |  |  |  |
| CU-13 |  |  |  | ● | ● |  |  |  |
| CU-14 |  |  |  |  | ● |  |  |  |
| CU-15 |  |  |  |  |  | ● |  |  |
| CU-16 |  |  |  |  |  | ● |  |  |
| CU-17 |  |  |  |  |  | ● |  |  |
| CU-18 |  |  |  |  |  |  | ● |  |
| CU-19 |  |  |  |  |  |  | ● |  |
| CU-20 |  |  |  |  |  |  | ● |  |
| CU-21 |  |  | ● |  |  |  |  | ● |
| CU-22 |  |  |  |  | ● |  |  |  |
| CU-23 | ● |  |  |  |  |  | ● |  |

Todos los objetivos están cubiertos por al menos un caso de uso. OBJ-08 (móvil e idiomas) se cubre sobre todo con requisitos no funcionales (RNF-3.x, RNF-7.03).

## 13.2 Casos de uso × requisitos funcionales

| Caso de uso | Requisitos funcionales |
| --- | --- |
| CU-01 | FR-1.01 |
| CU-02 | FR-1.02, FR-1.03 |
| CU-03 | FR-1.04 |
| CU-04 | FR-1.05, FR-1.06 |
| CU-05 | FR-1.07, FR-1.08, FR-1.09, FR-4.09 |
| CU-06 | FR-2.01, FR-2.02, FR-2.03 |
| CU-07 | FR-2.04, FR-2.05, FR-2.06, FR-2.07, FR-2.12 |
| CU-08 | FR-2.09, FR-2.11 |
| CU-09 | FR-2.08 |
| CU-10 | FR-2.10, FR-3.01, FR-3.03 a FR-3.11, FR-3.13 a FR-3.18, FR-3.20, FR-3.21, FR-4.01, FR-4.05 |
| CU-11 | FR-3.02 a FR-3.10, FR-3.12 a FR-3.18, FR-3.20, FR-3.21, FR-4.05 |
| CU-12 | FR-3.19, FR-4.04 |
| CU-13 | FR-4.02 a FR-4.09, FR-4.14, FR-4.15 |
| CU-14 | FR-4.10 a FR-4.13 |
| CU-15 | FR-5.01 a FR-5.07, FR-5.10 |
| CU-16 | FR-5.08 |
| CU-17 | FR-5.09 |
| CU-18 | FR-6.01, FR-6.02, FR-6.04, FR-6.05 |
| CU-19 | FR-6.03, FR-6.04, FR-6.12, FR-6.14 |
| CU-20 | FR-6.06 |
| CU-21 | FR-6.07, FR-6.08, FR-6.09, FR-6.10 |
| CU-22 | FR-6.07 |
| CU-23 | FR-1.10, FR-1.11, FR-1.12, FR-1.13 |

Requisitos funcionales sin caso de uso: FR-6.11 y FR-6.13. FR-6.13 (copia automática) lo hace el servidor sin que nadie lo pida. FR-6.11 (instalar como PWA) se trata como requisito de plataforma y se verifica con RNF-7.03.

## 13.3 Tests automáticos × requisitos

| Test | Cubre |
| --- | --- |
| `ApiIntegrationTest.protectedEndpointsRequireToken` | AC-1.5, RNF-1.04 |
| `ApiIntegrationTest.registerRejectsDuplicatesAndWeakPasswords` | AC-1.1, RN-1.01, RN-1.02 |
| `ApiIntegrationTest.loginFailsWithWrongPasswordAndLocksAfterRepeatedFailures` | AC-1.2, RN-1.03, RN-1.04, RNF-1.06 |
| `ApiIntegrationTest.refreshTokenRotatesAndReuseRevokesSession` | AC-1.3, RN-1.05, RN-1.06, RN-1.07 |
| `ApiIntegrationTest.usersCannotSeeOrOverwriteEachOthersData` | AC-1.6, RN-1.08, RNF-1.05 |
| `ApiIntegrationTest.completedTrainingIsSavedWithItsSetsAndDeletedTogether` | AC-3.4, RN-3.05, RN-3.06, RNF-2.01 |
| `ApiIntegrationTest.backupExportsAndRestoresUserData` | AC-6.1, RN-6.01, RN-6.05 |
| `ApiIntegrationTest.catalogIsPublicAndTranslated` | AC-5.2, RN-5.08 |
| `CatalogFilesTest.eachFileHoldsOneMuscleAndOneExercisePerLine` | AC-5.1, RN-5.01, RN-5.02, RN-5.03 |
| `CatalogAndTranslationTest.everyExerciseHasASpanishNameAndAKnownGroup` | AC-5.1, RN-5.03, RN-5.04 |
| `CatalogAndTranslationTest.translationsAreCachedAndFailuresFallBackToOriginal` | AC-5.4, RN-5.05, RN-5.06, RNF-2.04 |
| `CatalogAndTranslationTest.holdsStretchesAndCardioAreMeasuredByTime` | AC-5.10, RN-5.14 |
| `ExerciseNotesApiTest.notesArePrivateAndTravelWithTheBackup` | AC-5.6, RN-5.10, RN-6.01, RNF-1.05 |
| `ExerciseNotesApiTest.noteWithoutExerciseIsRejected` | AC-5.6, RN-5.10, RNF-1.08 |
| `DataIntegrityApiTest.deletingAFolderKeepsItsRoutinesWithoutFolder` | AC-2.7, RN-2.06, RNF-2.01 |
| `DataIntegrityApiTest.patchingAFieldToNullClearsIt` | AC-2.8, RN-2.09 |
| `DataIntegrityApiTest.deletingACustomExerciseRemovesItFromRoutinesAndKeepsHistory` | AC-5.8, RN-5.12, RNF-2.01 |
| `DataIntegrityApiTest.invalidValuesAreRejected` | AC-2.9, RN-2.10, RN-3.12, RNF-1.08 |
| `DataIntegrityApiTest.mergeAddsWhatIsMissingWithoutDeletingAndIsAtomic` | AC-6.2, RN-6.03, RNF-1.08, RNF-2.01 |
| `DataIntegrityApiTest.mergeNeverTakesAnotherUsersRecords` | AC-6.2, RN-6.03, RNF-1.05 |
| `TrainingCorrectionApiTest.correctingASessionUpdatesSetsVolumeAndRecordsTogether` | AC-4.9, RN-4.15, RNF-1.05 |
| `TrainingCorrectionApiTest.anInvalidCorrectionChangesNothing` | AC-4.9, RN-4.15, RNF-1.05, RNF-1.08, RNF-2.01 |
| `TimedSetsApiTest` (6 casos) | AC-2.10, AC-3.16, RN-2.11, RN-3.15, RN-4.18, RNF-1.08 |
| `SpanishRegisterTest.mixedInstructionsEndUpInTu` | AC-5.9, RN-5.13 |
| `SpanishRegisterTest.leavesNounsAndTextAlreadyInTuUntouched` | AC-5.9, RN-5.13 |
| `SpanishRegisterTest.appliesOnlyToSpanishAndToCachedTranslationsToo` | AC-5.9, RN-5.05, RN-5.13 |
| `SpaRoutesTest.reactRoutesForwardToIndex` | RNF-7.02 |
| `AccountSecurityTest.passwordsOfUpTo128CharactersWorkAndEveryCharacterCounts` | AC-1.13, RN-1.02 |
| `AccountSecurityTest.passwordsSavedByEarlierVersionsStillWork` | AC-1.13, RN-1.02, RNF-1.02 |
| `AccountSecurityTest.expiredRefreshTokensAreDeletedButRevokedOnesAreKeptToDetectReuse` | RN-1.07, RN-1.13 |
| `AccountManagementApiTest.changingThePasswordClosesEveryOtherSessionAtOnceAndKeepsThisOne` | AC-1.14, RN-1.07, RN-1.16 |
| `AccountManagementApiTest.aWrongCurrentPasswordChangesNothingAndCountsAsAFailedAttempt` | AC-1.15, RN-1.03, RN-1.15, RNF-1.06 |
| `AccountManagementApiTest.theNewPasswordFollowsTheSameRulesAndBothActionsNeedASession` | RN-1.02, RN-1.16, RNF-1.04 |
| `AccountManagementApiTest.deletingTheAccountRemovesEveryTraceAndNothingFromOthers` | AC-1.16, RN-1.17, RNF-1.05, RNF-2.01 |
| `AccountManagementApiTest.signingOutTheOtherDevicesKeepsThisOneAndThePassword` | AC-1.17, RN-1.07, RN-1.18 |
| `AccountManagementApiTest.signingOutTheOtherDevicesNeedsThePasswordAndASession` | AC-1.17, RN-1.15, RNF-1.04 |
| `PasswordResetCommandTest` (3 casos) | AC-1.18, RN-1.19, RN-1.20 |
| `ErrorHandlingApiTest` (11 casos) | AC-6.13, RN-6.11, RN-6.15, RNF-1.08, RNF-2.01 |
| `BackupMergeTest` (3 casos) | RN-6.03, RNF-5.06 |
| `WorkoutImportApiTest.savesWorkoutsExercisesAndRecordsTogether` | AC-6.14, RN-6.20 |
| `WorkoutImportApiTest.anythingInvalidChangesNothing` | AC-6.15, RN-6.18, RN-6.20, RNF-1.08, RNF-2.01 |
| `WorkoutImportApiTest.theSameImportTwiceIsRejectedInsteadOfDuplicatingRecords` | AC-6.15, RN-6.20, RNF-2.03 |
| `WorkoutImportApiTest.neverTouchesAnotherUsersData` | AC-6.15, RN-1.08, RNF-1.05 |
| `DatabaseBackupsTest` (4 casos) | AC-6.16, RN-6.21, RN-6.22, RNF-2.01 |
| `AutoBackupTest` (3 casos) | AC-6.16, RN-6.21, RN-6.23, RNF-1.04 |
| `RestoreBackupCommandTest` (3 casos) | AC-6.17, RN-6.24, RN-6.25 |
| `HttpDeliveryTest` (4 casos) | RNF-1.10, RNF-5.07 |
| `api.test.js` (8 casos) | AC-1.3, AC-1.4, AC-6.8, AC-6.9, RN-6.11, RNF-1.03, RNF-3.08, RNF-5.05 |
| `prs.test.js` (9 casos) | AC-4.2, AC-4.8, RN-4.05, RN-4.06, RN-4.07, RN-4.08, RN-4.09 |
| `calculations.test.js` (20 casos) | AC-1.7, AC-4.3, RN-1.09, RN-3.07, RN-4.04 |
| `ui-rules.test.js` (8 casos) | AC-2.5, AC-4.1, AC-4.4, RN-2.02, RN-2.03, RN-4.03, RN-4.10, RN-4.11, RN-4.14, RNF-3.05 |
| `body-figure.test.js` (4 casos) | AC-4.4, AC-4.10, RN-4.10, RN-4.12, RN-4.13, RN-4.16 |
| `theme.test.js` (2 casos) | RNF-4.01, RNF-4.02 |
| `backup-and-notes.test.js` (8 casos) | AC-2.8, AC-5.6, AC-6.3, RN-2.09, RN-5.10, RN-5.11, RN-6.02 |
| `notifications.test.js` (1 caso) | AC-6.6, RN-6.07, RN-6.09 |
| `workout-rules.test.js` (14 casos) | AC-3.2, AC-3.6, AC-3.10, RN-2.01, RN-3.01, RN-3.02, RN-3.03, RN-3.07 |
| `streaks-and-plates.test.js` (18 casos) | AC-3.7, AC-4.1, AC-6.6, RN-3.09, RN-4.01, RN-4.02, RN-4.03, RN-6.06 |
| `workout-timer.test.js` (8 casos) | AC-3.1, AC-3.11, AC-3.12, RN-3.04, RN-3.10, RN-3.11, RNF-2.07 |
| `exports.test.js` (8 casos) | AC-6.5, AC-6.10, RN-6.04, RN-6.09 |
| `session-correction.test.js` (4 casos) | AC-4.9, RN-4.05, RN-4.07, RN-4.08, RN-4.15, RN-3.07 |
| `browser-cache.test.js` (2 casos) | AC-6.12, RN-6.14, RNF-2.02 |
| `insecure-context.test.js` (4 casos) | RNF-7.07 |
| `session.test.js` (5 casos) | AC-1.11, AC-1.12, AC-6.8, RN-1.11, RN-1.12 |
| `workout-session-storage.test.js` (4 casos) | AC-3.13, AC-3.15, RN-3.08, RN-3.13, RN-6.14 |
| `finish-workout.test.js` (2 casos) | AC-3.14, RN-3.14, RN-4.15, RNF-2.03 |
| `onboarding-and-dialogs.test.jsx` (5 casos) | AC-1.10, RN-1.14, RNF-3.09 |
| `account.test.jsx` (7 casos) | AC-1.14, AC-1.15, AC-1.16, AC-1.17, AC-1.18, RN-1.15, RN-1.16, RN-1.17, RN-1.18 |
| `workout-csv.test.js` (21 casos) | AC-6.14, AC-6.15, RN-6.16, RN-6.17, RN-6.18 |
| `match-exercises.test.js` (36 casos) | AC-6.14, RN-6.19 |
| `import-workouts.test.js` (9 casos) | AC-6.14, RN-3.15, RN-4.15, RN-6.17, RN-6.20 |
| `import-sheet.test.jsx` (7 casos) | AC-6.14, AC-6.15, RN-6.17, RN-6.18, RN-6.19 |
| `dates.test.js` (3 casos) | RN-4.17 |
| `auto-backup.test.jsx` (5 casos) | AC-6.16, RN-6.23 |
| `timed-sets.test.js` (22 casos) | AC-3.16, AC-4.11, RN-3.15, RN-4.15, RN-4.18 |
| `timed-workout.test.jsx` (17 casos) | AC-2.10, AC-3.16, AC-3.17, AC-5.10, RN-2.11, RN-3.15, RN-3.16, RN-3.17 |
| `timed-progress.test.jsx` (5 casos) | AC-4.11, RN-4.18 |
| `npm run check:i18n` | AC-6.7, RN-6.09, RNF-6.05 |

## 13.4 Cobertura de las reglas de negocio

| Regla | Verificación |
| --- | --- |
| RN-1.01 | Automatizada (ApiIntegrationTest) |
| RN-1.02 | Automatizada (ApiIntegrationTest, AccountSecurityTest) |
| RN-1.03 | Automatizada (ApiIntegrationTest) |
| RN-1.04 | Automatizada (ApiIntegrationTest) |
| RN-1.05 | Automatizada (ApiIntegrationTest) |
| RN-1.06 | Automatizada (ApiIntegrationTest) |
| RN-1.07 | Automatizada (ApiIntegrationTest) |
| RN-1.08 | Automatizada (ApiIntegrationTest) |
| RN-1.09 | Automatizada (calculations.test.js) |
| RN-1.10 | Manual (ver la prueba de aceptación del módulo) |
| RN-1.11 | Automatizada (session.test.js) |
| RN-1.12 | Automatizada (session.test.js) |
| RN-1.13 | Automatizada (AccountSecurityTest) |
| RN-1.14 | Automatizada (onboarding-and-dialogs.test.jsx) |
| RN-1.15 | Automatizada (AccountManagementApiTest, account.test.jsx) |
| RN-1.16 | Automatizada (AccountManagementApiTest, account.test.jsx) |
| RN-1.17 | Automatizada (AccountManagementApiTest, account.test.jsx) |
| RN-1.18 | Automatizada (AccountManagementApiTest, account.test.jsx) |
| RN-1.19 | Automatizada (PasswordResetCommandTest) |
| RN-1.20 | Automatizada (PasswordResetCommandTest) |
| RN-2.01 | Automatizada (workout-rules.test.js) |
| RN-2.02 | Automatizada (ui-rules.test.js) |
| RN-2.03 | Automatizada (ui-rules.test.js) |
| RN-2.04 | Manual (ver la prueba de aceptación del módulo) |
| RN-2.05 | Manual (ver la prueba de aceptación del módulo) |
| RN-2.06 | Automatizada (DataIntegrityApiTest) |
| RN-2.07 | Manual (ver la prueba de aceptación del módulo) |
| RN-2.08 | Manual (ver la prueba de aceptación del módulo) |
| RN-2.09 | Automatizada (DataIntegrityApiTest, backup-and-notes.test.js) |
| RN-2.10 | Automatizada (DataIntegrityApiTest) |
| RN-2.11 | Automatizada (TimedSetsApiTest, timed-workout.test.jsx) |
| RN-3.01 | Automatizada (workout-rules.test.js) |
| RN-3.02 | Automatizada (workout-rules.test.js) |
| RN-3.03 | Automatizada (workout-rules.test.js) |
| RN-3.04 | Automatizada (workout-timer.test.js) |
| RN-3.05 | Automatizada (ApiIntegrationTest) |
| RN-3.06 | Automatizada (ApiIntegrationTest) |
| RN-3.07 | Automatizada (calculations.test.js, session-correction.test.js, workout-rules.test.js) |
| RN-3.08 | Automatizada (workout-session-storage.test.js) |
| RN-3.09 | Automatizada (streaks-and-plates.test.js) |
| RN-3.10 | Automatizada (workout-timer.test.js) |
| RN-3.11 | Automatizada (workout-timer.test.js) |
| RN-3.12 | Automatizada (DataIntegrityApiTest) |
| RN-3.13 | Automatizada (workout-session-storage.test.js) |
| RN-3.14 | Automatizada (finish-workout.test.js) |
| RN-3.15 | Automatizada (timed-sets.test.js, TimedSetsApiTest, import-workouts.test.js) |
| RN-3.16 | Automatizada (timed-workout.test.jsx) |
| RN-3.17 | Automatizada (timed-workout.test.jsx) |
| RN-4.01 | Automatizada (streaks-and-plates.test.js) |
| RN-4.02 | Automatizada (streaks-and-plates.test.js) |
| RN-4.03 | Automatizada (streaks-and-plates.test.js, ui-rules.test.js) |
| RN-4.04 | Automatizada (calculations.test.js) |
| RN-4.05 | Automatizada (prs.test.js, session-correction.test.js) |
| RN-4.06 | Automatizada (prs.test.js) |
| RN-4.07 | Automatizada (prs.test.js, session-correction.test.js) |
| RN-4.08 | Automatizada (prs.test.js, session-correction.test.js) |
| RN-4.09 | Automatizada (prs.test.js) |
| RN-4.10 | Automatizada (body-figure.test.js, ui-rules.test.js) |
| RN-4.11 | Automatizada (ui-rules.test.js) |
| RN-4.12 | Automatizada (body-figure.test.js) |
| RN-4.13 | Automatizada (body-figure.test.js) |
| RN-4.14 | Automatizada (ui-rules.test.js) |
| RN-4.15 | Automatizada (TrainingCorrectionApiTest, session-correction.test.js) |
| RN-4.16 | Automatizada (body-figure.test.js) |
| RN-4.17 | Automatizada (dates.test.js) |
| RN-4.18 | Automatizada (timed-sets.test.js, TimedSetsApiTest) |
| RN-5.01 | Automatizada (CatalogFilesTest) |
| RN-5.02 | Automatizada (CatalogFilesTest) |
| RN-5.03 | Automatizada (CatalogAndTranslationTest, CatalogFilesTest) |
| RN-5.04 | Automatizada (CatalogAndTranslationTest) |
| RN-5.05 | Automatizada (CatalogAndTranslationTest, SpanishRegisterTest) |
| RN-5.06 | Automatizada (CatalogAndTranslationTest) |
| RN-5.07 | Manual (ver la prueba de aceptación del módulo) |
| RN-5.08 | Automatizada (ApiIntegrationTest) |
| RN-5.09 | Manual (ver la prueba de aceptación del módulo) |
| RN-5.10 | Automatizada (ExerciseNotesApiTest, backup-and-notes.test.js) |
| RN-5.11 | Automatizada (backup-and-notes.test.js) |
| RN-5.12 | Automatizada (DataIntegrityApiTest) |
| RN-5.13 | Automatizada (SpanishRegisterTest) |
| RN-5.14 | Automatizada (CatalogAndTranslationTest) |
| RN-6.01 | Automatizada (ApiIntegrationTest, ExerciseNotesApiTest) |
| RN-6.02 | Automatizada (backup-and-notes.test.js) |
| RN-6.03 | Automatizada (DataIntegrityApiTest, BackupMergeTest) |
| RN-6.04 | Automatizada (exports.test.js) |
| RN-6.05 | Automatizada (ApiIntegrationTest) |
| RN-6.06 | Automatizada (streaks-and-plates.test.js) |
| RN-6.07 | Automatizada (notifications.test.js) |
| RN-6.08 | Manual (ver la prueba de aceptación del módulo) |
| RN-6.09 | Automatizada (check:i18n, exports.test.js, notifications.test.js) |
| RN-6.10 | Manual (ver la prueba de aceptación del módulo) |
| RN-6.11 | Automatizada (api.test.js, ErrorHandlingApiTest) |
| RN-6.12 | Manual (ver la prueba de aceptación del módulo) |
| RN-6.13 | Manual (ver la prueba de aceptación del módulo) |
| RN-6.14 | Automatizada (browser-cache.test.js, workout-session-storage.test.js) |
| RN-6.15 | Automatizada (ErrorHandlingApiTest) |
| RN-6.16 | Automatizada (workout-csv.test.js) |
| RN-6.17 | Automatizada (workout-csv.test.js, import-workouts.test.js, import-sheet.test.jsx) |
| RN-6.18 | Automatizada (workout-csv.test.js, import-sheet.test.jsx, WorkoutImportApiTest) |
| RN-6.19 | Automatizada (match-exercises.test.js, import-sheet.test.jsx) |
| RN-6.20 | Automatizada (import-workouts.test.js, WorkoutImportApiTest) |
| RN-6.21 | Automatizada (AutoBackupTest, DatabaseBackupsTest) |
| RN-6.22 | Automatizada (DatabaseBackupsTest) |
| RN-6.23 | Automatizada (AutoBackupTest, auto-backup.test.jsx) |
| RN-6.24 | Automatizada (RestoreBackupCommandTest) |
| RN-6.25 | Automatizada (RestoreBackupCommandTest) |

**94 de 105 reglas** tienen al menos un test automático. Las 11 restantes se comprueban con pruebas de aceptación manuales.

## 13.5 Cobertura de las pruebas de aceptación

| Prueba | Estado |
| --- | --- |
| AC-1.1 | Automatizada |
| AC-1.2 | Automatizada |
| AC-1.3 | Automatizada |
| AC-1.4 | Automatizada |
| AC-1.5 | Automatizada |
| AC-1.6 | Automatizada |
| AC-1.7 | Automatizada |
| AC-1.8 | Manual |
| AC-1.9 | Manual |
| AC-1.10 | Automatizada |
| AC-1.11 | Automatizada |
| AC-1.12 | Automatizada |
| AC-1.13 | Automatizada |
| AC-1.14 | Automatizada |
| AC-1.15 | Automatizada |
| AC-1.16 | Automatizada |
| AC-1.17 | Automatizada |
| AC-1.18 | Automatizada |
| AC-2.1 | Manual |
| AC-2.2 | Manual |
| AC-2.3 | Manual |
| AC-2.4 | Manual |
| AC-2.5 | Automatizada |
| AC-2.6 | Manual |
| AC-2.7 | Automatizada |
| AC-2.8 | Automatizada |
| AC-2.9 | Automatizada |
| AC-2.10 | Automatizada |
| AC-3.1 | Automatizada |
| AC-3.2 | Automatizada |
| AC-3.3 | Prueba de navegador (13/11/2026) |
| AC-3.4 | Automatizada |
| AC-3.5 | Manual |
| AC-3.6 | Automatizada |
| AC-3.7 | Automatizada |
| AC-3.8 | Manual |
| AC-3.9 | Prueba de navegador (13/11/2026) |
| AC-3.10 | Automatizada |
| AC-3.11 | Automatizada |
| AC-3.12 | Automatizada |
| AC-3.13 | Automatizada |
| AC-3.14 | Automatizada |
| AC-3.15 | Automatizada |
| AC-3.16 | Automatizada |
| AC-3.17 | Automatizada |
| AC-4.1 | Automatizada |
| AC-4.2 | Automatizada |
| AC-4.3 | Automatizada |
| AC-4.4 | Automatizada |
| AC-4.5 | Manual |
| AC-4.6 | Manual |
| AC-4.7 | Manual |
| AC-4.8 | Automatizada |
| AC-4.9 | Automatizada |
| AC-4.10 | Automatizada |
| AC-4.11 | Automatizada |
| AC-5.1 | Automatizada |
| AC-5.2 | Automatizada |
| AC-5.3 | Manual |
| AC-5.4 | Automatizada |
| AC-5.5 | Manual |
| AC-5.6 | Automatizada |
| AC-5.7 | Manual |
| AC-5.8 | Automatizada |
| AC-5.9 | Automatizada |
| AC-5.10 | Automatizada |
| AC-6.1 | Automatizada |
| AC-6.2 | Automatizada |
| AC-6.3 | Automatizada |
| AC-6.4 | Manual |
| AC-6.5 | Automatizada |
| AC-6.6 | Automatizada |
| AC-6.7 | Manual |
| AC-6.8 | Automatizada |
| AC-6.9 | Automatizada |
| AC-6.10 | Automatizada |
| AC-6.11 | Prueba de navegador (17/11/2026) |
| AC-6.12 | Automatizada |
| AC-6.13 | Automatizada |
| AC-6.14 | Automatizada |
| AC-6.15 | Automatizada |
| AC-6.16 | Automatizada |
| AC-6.17 | Automatizada |

**66 de 83 pruebas** están automatizadas o verificadas con una prueba de navegador.
