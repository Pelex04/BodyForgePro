import { useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Info,
  X,
  XCircle,
} from "lucide-react";
import { createNotification } from "../lib/notifications";

export const Toast = ({ message, type, onClose }) => {
  const icons = {
    success: <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
    error: <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
    info: <Info className="w-4 h-4 sm:w-5 sm:h-5" />,
    warning: <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />,
  };

  const styles = {
    success: "bg-emerald-600 border-emerald-500",
    error: "bg-red-600 border-red-500",
    info: "bg-blue-600 border-blue-500",
    warning: "bg-amber-600 border-amber-500",
  };

  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`${styles[type]} border-l-4 text-white px-3 py-2.5 sm:px-4 sm:py-3 rounded-lg shadow-lg flex items-center gap-2 sm:gap-3 w-full sm:min-w-[320px] sm:max-w-[400px]`}
    >
      <div className="flex-shrink-0">{icons[type]}</div>
      <p className="text-xs sm:text-sm flex-1 leading-tight">{message}</p>
      <button
        onClick={onClose}
        aria-label="Dismiss notification"
        className="flex-shrink-0 hover:bg-white/20 rounded p-1 transition-colors"
      >
        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  );
};

export const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 sm:top-20 left-2 right-2 sm:left-auto sm:right-4 z-[120] space-y-2 sm:space-y-3 pointer-events-none"
    >
      <div className="pointer-events-auto space-y-2 sm:space-y-3">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>
    </div>
  );
};

window.createNotification = createNotification;
