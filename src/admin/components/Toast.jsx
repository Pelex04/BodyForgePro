import { useEffect } from 'react';
import {
  CheckCircle,
  X,
  XCircle,
} from 'lucide-react';

export const Toast = ({ message, type, onClose }) => {
  const icons = {
    success: <CheckCircle className="w-6 h-6" />,
    error: <XCircle className="w-6 h-6" />,
  };

  const styles = {
    success: 'bg-gradient-to-r from-emerald-500 to-emerald-600',
    error: 'bg-gradient-to-r from-red-500 to-red-600',
  };

  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`${styles[type]} text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 min-w-[320px]`}>
      {icons[type]}
      <p className="flex-1 font-semibold text-sm">{message}</p>
      <button onClick={onClose} className="hover:bg-white/20 rounded-full p-1.5">
        <X className="w-5 h-5" />
      </button>
    </div>
  );
};

export const ToastContainer = ({ toasts, removeToast }) => (
  <div className="fixed top-4 right-4 z-[100] space-y-3">
    {toasts.map(toast => <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />)}
  </div>
);
