import { useCallback, useId, useRef, useState } from "react";
import { ConfirmContext } from "../lib/confirmContext";
import { useDialog } from "../hooks/useDialog";

function ConfirmDialog({ request, onResult }) {
  const [typed, setTyped] = useState("");
  const titleId = useId();
  const messageId = useId();
  const dialogRef = useDialog(true, () => onResult(false));

  const {
    title = "Are you sure?",
    message = "",
    confirmLabel = "Confirm",
    danger = false,
    requireText = "",
  } = request;

  const canConfirm = !requireText || typed === requireText;

  const submit = (event) => {
    event.preventDefault();
    if (canConfirm) onResult(true);
  };

  return (
    <div
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={submit}
        className="w-full max-w-md bg-zinc-900 border-2 border-zinc-700 rounded-xl p-6 shadow-2xl"
      >
        <h2 id={titleId} className="text-xl font-black uppercase text-white mb-3">
          {title}
        </h2>
        <p id={messageId} className="text-gray-300 text-sm whitespace-pre-line mb-5">
          {message}
        </p>

        {requireText && (
          <label className="block mb-5">
            <span className="block text-xs text-gray-400 mb-2">
              Type <strong className="text-white">{requireText}</strong> to confirm
            </span>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
            />
          </label>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onResult(false)}
            className="flex-1 py-3 rounded-lg font-bold text-sm uppercase bg-zinc-800 hover:bg-zinc-700 text-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className={`flex-1 py-3 rounded-lg font-bold text-sm uppercase text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              danger ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        // A second request replaces the first, which counts as a "no".
        resolverRef.current?.(false);
        resolverRef.current = resolve;
        setRequest(options);
      }),
    []
  );

  const onResult = useCallback((result) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setRequest(null);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && <ConfirmDialog request={request} onResult={onResult} />}
    </ConfirmContext.Provider>
  );
}
