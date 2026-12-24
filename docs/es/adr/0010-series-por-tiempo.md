# ADR-0010: la medida la decide el ejercicio, y el tiempo tiene su propio campo

[English](../../en/adr/0010-timed-sets.md) · **Español**

**Estado:** aceptado
**Fecha:** 24 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

Todo se medía en repeticiones, así que una plancha no se podía apuntar. El catálogo tiene más de cien ejercicios así (planchas, isométricos, estiramientos, cardio), y al importar de Hevy o Strong esas series se perdían.

Ya hay datos guardados: planchas apuntadas como "12 repeticiones" y rutinas con la plancha en 3 × `8-12`. Lo nuevo no puede cambiarles el significado.

## Decisión

- **El ejercicio dice cómo se mide** (`porTiempo`), no cada serie. En el catálogo sale de `"timed": true`, puesto a mano en 122 ejercicios. En los propios lo elige quien los crea.
- **Una serie por tiempo lleva `duracionSegundos` y 0 repeticiones.** El campo es nuevo y opcional: las series antiguas no lo tienen y se siguen viendo en repeticiones.
- **El objetivo de la rutina también es un campo nuevo**, `segundosObjetivo`. Un `8-12` antiguo no se convierte en segundos: el ejercicio sale sin objetivo hasta que se le ponga uno.
- **El récord es la serie más larga con el mismo peso** (`tiempo_mismo_peso`), con las reglas del de repeticiones.
- **Del cronómetro de la serie se guarda la hora de inicio**, no los segundos, igual que en el descanso.

## Opciones para guardar el tiempo

### A: un campo opcional en la serie y la medida en el ejercicio (elegida)

| Aspecto | Valoración |
| --- | --- |
| Datos antiguos | No se tocan. La base de datos añade las columnas al arrancar |
| Volumen, 1RM y mapa | Siguen igual: con 0 repeticiones, el volumen es 0 |
| Coste | Cada pantalla que enseña una serie tiene que mirar si va por tiempo |

### B: guardar los segundos en el campo de repeticiones

| Aspecto | Valoración |
| --- | --- |
| Datos antiguos | Una plancha de "12 repeticiones" pasaría a ser de 12 segundos |
| Volumen, 1RM y mapa | Un paseo de 60 s con 40 kg sumaría 2.400 kg |
| Coste | El menor |

### C: elegir la medida en cada serie

| Aspecto | Valoración |
| --- | --- |
| Datos antiguos | No se tocan |
| Volumen, 1RM y mapa | Siguen igual |
| Coste | Una decisión más en cada serie, que casi siempre sería la misma |

## Por qué

B es la más barata y la única que estropea datos sin avisar. C da una libertad que casi nadie usa, a cambio de un toque más en plena serie.

La lista del catálogo se revisa a mano porque la clasificación de la fuente no sirve: entre los ejercicios "static" hay algunos que se cuentan, y 29 de los 123 estiramientos son dinámicos.

## Consecuencias

- La medida de un ejercicio del catálogo se cambia en su línea del fichero. Un test fija cuántos hay.
- Cambiar la medida de un ejercicio propio no convierte sus series: cada una se enseña como se guardó.
- Los entrenos importados antes de este cambio no recuperan sus series por tiempo, porque un entreno ya importado no se vuelve a leer (ADR-0008).
- La distancia sigue sin tener sitio. Si algún día hace falta, sería otro campo de la serie.
- Una copia hecha con esta versión se puede restaurar en una anterior solo si no tiene récords de tiempo: el tipo de récord no existía.

## Tareas

- [x] Servidor, catálogo, reglas, pantallas e importación, con sus tests.
- [x] Prueba con el `.jar` sobre una base de datos creada con la versión anterior.
- [ ] Probar el cronómetro en un móvil de verdad: el pitido y la pantalla encendida dependen del navegador.
