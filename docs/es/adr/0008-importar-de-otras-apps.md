# ADR-0008: al importar de otra app, los ejercicios se relacionan por igualdad, nunca por parecido

[English](../../en/adr/0008-importing-from-other-apps.md) · **Español**

**Estado:** aceptado
**Fecha:** 23 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

Quien viene de Hevy o de Strong pierde su historial. Las dos exportan un CSV con una fila por serie, pero ninguna publica su formato, y sus ejercicios no se llaman como los del catálogo: "Bench Press (Barbell)" es aquí "Barbell Bench Press - Medium Grip".

Un ejercicio mal relacionado hace daño sin que se note: mezcla kilos de dos ejercicios en la misma gráfica, inventa récords y cambia el peso que se sugiere. La primera versión de la app ya tuvo ese problema al buscar las imágenes por parecido.

## Decisión

- **Un nombre se relaciona solo si coincide.** Vale un ejercicio propio que se llame igual, uno del catálogo con las mismas palabras en otro orden ("Deadlift (Barbell)" y "Barbell Deadlift") o una lista de equivalencias escrita a mano en `matchExercises.js`. Si dos ejercicios del catálogo encajan, no se elige ninguno.
- **Lo que no coincide se propone como ejercicio nuevo**, con un grupo muscular que se puede cambiar. Antes de guardar se ve la relación completa y se puede corregir.
- **El fichero se lee en el navegador**, y al servidor llega todo junto en una transacción (`POST /api/data/import-workouts`).
- **El identificador de un entreno importado sale de la app, la cuenta y su hora de inicio** (`hevy-7-20240328172900`). Volver a importar el fichero no lo repite, aunque se le haya cambiado el nombre en la otra app, y dos personas del mismo servidor no se pisan.
- **Una fila que no se entiende para la importación entera.** Es preferible a un historial incompleto sin saberlo.

## Opciones para relacionar los ejercicios

### A: igualdad y lista revisada (elegida)

| Aspecto | Valoración |
| --- | --- |
| Aciertos | 120 de 209 nombres habituales de Hevy, sin revisar nada |
| Errores | Solo los de la lista, que se puede leer y corregir |
| Mantenimiento | Añadir una línea por cada equivalencia nueva |

### B: parecido entre textos

| Aspecto | Valoración |
| --- | --- |
| Aciertos | Más |
| Errores | "Bench Press (Band)" y "Bench Press (Barbell)" se parecen más entre sí que a su equivalente |
| Mantenimiento | Ninguno, pero cada error es difícil de explicar |

### C: crear siempre ejercicios nuevos

| Aspecto | Valoración |
| --- | --- |
| Aciertos | Ninguno: no habría fotos ni instrucciones, y las rutinas nuevas no verían el historial |
| Errores | Ninguno |
| Mantenimiento | Ninguno |

## Por qué

Un ejercicio de más se ve y se corrige en la vista previa. Uno mal relacionado no se ve, y deshacerlo obliga a borrar los entrenos. Por eso, ante la duda, la app no relaciona.

Hasta el mismo nombre puede engañar: "Air Bike" es una bicicleta en Hevy y un abdominal en el catálogo. Esas excepciones también están en la lista.

## Consecuencias

- Una equivalencia nueva es una línea en `EQUIVALENTS`. Un test comprueba que su ejercicio existe en el catálogo.
- Si Hevy o Strong cambian sus cabeceras, la importación deja de reconocer el fichero y lo dice. Hay que añadir el formato en `workoutCsv.js`.
- No se importan el cardio, las series por tiempo ni las notas de cada ejercicio: la app no tiene dónde guardarlos. *Desde el 24/12/2026 las series por tiempo sí se importan, también las de cardio ([ADR-0010](0010-series-por-tiempo.md)).*
- Los récords se recalculan en el navegador. Con 1.000 entrenos tardaba 5,9 s y ahora 0,2 s, porque `recomputeRecordsFrom` guarda la mejor marca de cada peso en vez de repasar todo el historial.

## Tareas

- [x] Lectura, relación, vista previa y guardado, con sus tests.
- [x] Prueba en el navegador, entrando por la IP, con un fichero inventado de 318 entrenos.
- [ ] Probar con una exportación real de cada app.
