import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

vi.mock("./lib/supabase", async () => await import("./test/mockSupabase.js"));

import App from "./App";

describe("public site", () => {
  it("renders the page and a login button", async () => {
    render(<App />);
    expect(await screen.findAllByText(/login/i)).not.toHaveLength(0);
  });

  it("opens the login dialog and closes it with Escape", async () => {
    render(<App />);

    const [loginButton] = await screen.findAllByRole("button", {
      name: /login/i,
    });
    fireEvent.click(loginButton);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });
});
