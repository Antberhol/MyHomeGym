/** Fila de una lista de ajustes que hace algo al pulsarla. */
export function ActionRow({ icon: Icon, label, hint, onClick, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gym-card-2"
    >
      <Icon size={20} className={danger ? 'text-gym-danger' : 'text-gym-text-dim'} />
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${danger ? 'text-gym-danger' : 'text-gym-text-bright'}`}>
          {label}
        </span>
        {hint && <span className="block text-sm text-gym-text-muted">{hint}</span>}
      </span>
    </button>
  )
}
