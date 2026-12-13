import { useContext } from "react";
import { ConfirmContext } from "../lib/confirmContext";

/**
 * Returns confirm(options), which opens a dialog and resolves to true or false.
 * Options: title, message, confirmLabel, danger, requireText.
 * With requireText the person must type that word before they can confirm.
 */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) {
    throw new Error("useConfirm must be used inside a ConfirmProvider");
  }
  return confirm;
}
