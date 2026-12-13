import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfirmProvider } from "./ConfirmProvider";
import { useConfirm } from "../hooks/useConfirm";

function Harness({ options, onDone }) {
  const confirm = useConfirm();
  return <button onClick={async () => onDone(await confirm(options))}>ask</button>;
}

const setup = (options) => {
  const results = [];
  render(
    <ConfirmProvider>
      <Harness options={options} onDone={(r) => results.push(r)} />
    </ConfirmProvider>
  );
  fireEvent.click(screen.getByText("ask"));
  return results;
};

describe("ConfirmProvider", () => {
  it("resolves true when confirmed", async () => {
    const results = setup({ title: "Delete?", confirmLabel: "Delete" });
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(results).toEqual([true]));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("resolves false on cancel and on Escape", async () => {
    const results = setup({ title: "Delete?" });
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(results).toEqual([false]));

    fireEvent.click(screen.getByText("ask"));
    await screen.findByRole("alertdialog");
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(results).toEqual([false, false]));
  });

  it("needs the typed word before it can be confirmed", async () => {
    const results = setup({ confirmLabel: "Delete", requireText: "DELETE" });
    const confirmButton = await screen.findByRole("button", { name: "Delete" });
    expect(confirmButton).toBeDisabled();

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "delete" } });
    expect(confirmButton).toBeDisabled();

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "DELETE" } });
    expect(confirmButton).toBeEnabled();
    fireEvent.click(confirmButton);
    await waitFor(() => expect(results).toEqual([true]));
  });
});
