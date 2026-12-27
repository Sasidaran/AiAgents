import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App.jsx";

const task = {
  id: 1,
  title: "Write release notes",
  completed: false,
  created_at: "2026-12-27T06:00:00+00:00",
};

function jsonResponse(data, ok = true) {
  return Promise.resolve({
    ok,
    json: () => Promise.resolve(data),
  });
}

describe("task board", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("loads tasks and toggles completion through the API", async () => {
    fetch
      .mockReturnValueOnce(jsonResponse({ tasks: [task] }))
      .mockReturnValueOnce(jsonResponse({ task: { ...task, completed: true } }));

    render(<App />);
    expect(await screen.findByText("Write release notes")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Complete Write release notes" }),
    );

    expect(await screen.findByRole("button", { name: "Mark Write release notes" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(fetch).toHaveBeenLastCalledWith(
      "/api/tasks/1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ completed: true }),
      }),
    );
  });

  it("creates a task and clears the form", async () => {
    fetch
      .mockReturnValueOnce(jsonResponse({ tasks: [] }))
      .mockReturnValueOnce(
        jsonResponse({
          task: { ...task, title: "Ship the task board" },
        }),
      );

    render(<App />);
    await screen.findByText("A fresh start.");
    const input = screen.getByRole("textbox", { name: "Add a task" });
    await userEvent.type(input, "Ship the task board");
    await userEvent.click(screen.getByRole("button", { name: /Add task/ }));

    expect(await screen.findByText("Ship the task board")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(fetch).toHaveBeenLastCalledWith(
      "/api/tasks",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "Ship the task board" }),
      }),
    );
  });

  it("shows an API error and allows retrying the task load", async () => {
    fetch
      .mockReturnValueOnce(jsonResponse({ error: { message: "API is offline" } }, false))
      .mockReturnValueOnce(jsonResponse({ tasks: [] }));

    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("API is offline");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
    expect(screen.getByText("A fresh start.")).toBeInTheDocument();
  });
});
