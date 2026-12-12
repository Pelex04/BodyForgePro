import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("./lib/supabase", async () => await import("./test/mockSupabase.js"));

import App from "./App";

describe("admin dashboard", () => {
  afterEach(() => window.history.pushState({}, "", "/"));

  it("shows the admin login on /admin when nobody is logged in", async () => {
    window.history.pushState({}, "", "/admin");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: /admin access/i })
    ).toBeInTheDocument();
  });
});
