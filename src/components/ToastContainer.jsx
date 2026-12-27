import { CheckCircle2, Info, Trash2, X } from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useReadingList();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'neutral'
              ? Trash2
              : Info;

        return (
          <div key={toast.id} className={`toast is-${toast.type}`} role="status">
            <span className="toast-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
