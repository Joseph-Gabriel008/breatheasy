import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Icon } from './Icon.jsx';

const AUTO_DISMISS_MS = 4500;
const MAX_VISIBLE_TOASTS = 3;
const ToastContext = createContext(null);

/**
 * Render one announcement and own its dismissal timer.
 * @param {{toast:object,closeLabel:string,onDismiss:Function}} props
 * @returns {JSX.Element}
 */
function ToastItem({ toast, closeLabel, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [onDismiss, toast.id]);

  return (
    <div
      className={`toast toast--${toast.tone}`}
      role={toast.tone === 'error' ? 'alert' : 'status'}
    >
      <span className="toast-message">{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        aria-label={closeLabel}
        onClick={() => onDismiss(toast.id)}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/**
 * Provide toast notifications with bounded visibility and automatic cleanup.
 * @param {{children:React.ReactNode,closeLabel?:string}} props
 * @returns {JSX.Element}
 */
export function ToastProvider({ children, closeLabel = 'Close' }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message, tone = 'success') => {
    const id = nextId.current++;
    const safeTone = tone === 'error' || tone === 'info' ? tone : 'success';

    setToasts((current) =>
      [...current, { id, message, tone: safeTone }].slice(-MAX_VISIBLE_TOASTS),
    );
  }, []);

  const contextValue = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div className="toast-region" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} closeLabel={closeLabel} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Access the nearest toast provider.
 * @returns {{notify:(message:string,tone?:'success'|'error'|'info')=>void}}
 */
export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return context;
}
