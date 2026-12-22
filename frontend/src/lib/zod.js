import { z } from 'zod'

// Zod compila sus validadores con `eval` si puede. La política de seguridad de la app lo prohíbe
// (ADR-0004): sin esto, cada pantalla dejaría un aviso de bloqueo en la consola al comprobarlo.
z.config({ jitless: true })

export { z }
