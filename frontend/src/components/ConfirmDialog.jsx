export function ConfirmDialog({
  open,
  titleId,
  eyebrow = 'CONFIRM ACTION',
  title,
  message,
  cancelLabel = 'Cancel',
  confirmLabel = 'Confirm',
  confirmClassName = 'bg-[#B85332] text-white',
  disabled = false,
  onCancel,
  onConfirm,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 bg-[#181615]/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm bg-[#F4F0E6] border-2 border-[#181615] brutal-shadow p-6 space-y-4">
        <div>
          <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332]">
            {eyebrow}
          </p>
          <h3
            id={titleId}
            className="font-display text-2xl uppercase tracking-tight mt-1"
          >
            {title}
          </h3>
          <p className="text-sm text-[#5C574F] mt-2">{message}</p>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onConfirm}
            className={`flex-1 brutal-btn font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer ${confirmClassName}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
