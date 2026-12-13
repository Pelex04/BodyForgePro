import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("../lib/supabase", async () => await import("../test/mockSupabase.js"));

import { setTable } from "../test/mockSupabase.js";
import { ClassesSection } from "./ClassesSection";

const baseProps = {
  user: null,
  userMembership: null,
  showToast: vi.fn(),
  onAuthRequired: vi.fn(),
};

describe("ClassesSection", () => {
  beforeEach(() => {
    setTable("classes", [
      { id: "c1", title: "Morning HIIT", duration: 45, description: "Burn." },
    ]);
    baseProps.onAuthRequired.mockClear();
  });

  it("shows classes to visitors who are not logged in", async () => {
    render(<ClassesSection {...baseProps} />);
    expect(await screen.findByText("Morning HIIT")).toBeInTheDocument();
  });

  it("asks a visitor to log in when they try to book", async () => {
    render(<ClassesSection {...baseProps} />);
    fireEvent.click(await screen.findByRole("button", { name: /log in to book/i }));
    expect(baseProps.onAuthRequired).toHaveBeenCalledTimes(1);
  });

  it("requires a membership for a logged in member without one", async () => {
    render(<ClassesSection {...baseProps} user={{ id: "u1" }} />);
    expect(
      await screen.findByRole("button", { name: /membership required/i })
    ).toBeDisabled();
  });
});
