// Exportar e importar datos. Cada formato vive en su propio fichero dentro de lib/backup/.
export { exportAllDataJson, importAllDataJson } from './backup/jsonBackup'
export { exportTrainingsCsv, importTrainingsCsv } from './backup/csvTrainings'

/** El generador de PDF pesa más que toda la pantalla de Configuración: se descarga al pedir el resumen. */
export async function exportSummaryPdf() {
  const pdf = await import('./backup/pdfSummary')
  return pdf.exportSummaryPdf()
}
