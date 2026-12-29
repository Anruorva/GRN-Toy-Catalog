export interface ToastState {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className="toast-card">
        <span>{toast.message}</span>
        {toast.onUndo && (
          <button
            type="button"
            className="toast-undo-btn"
            onClick={() => {
              toast.onUndo?.();
              onDismiss();
            }}
          >
            {toast.undoLabel ?? 'Deshacer'}
          </button>
        )}
      </div>
    </div>
  );
}
