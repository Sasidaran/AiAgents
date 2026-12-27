import { useCallback, useEffect, useMemo, useState } from "react";

const FILTERS = ["All tasks", "To do", "Completed"];

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Something went wrong. Try again.");
  }

  return data;
}

function Icon({ name, className = "size-5" }) {
  const shared = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 1.7,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  };

  if (name === "check") {
    return (
      <svg {...shared}>
        <path d="m5 12 4 4L19 6" />
      </svg>
    );
  }

  if (name === "plus") {
    return (
      <svg {...shared}>
        <path d="M12 5v14M5 12h14" />
      </svg>
    );
  }

  if (name === "trash") {
    return (
      <svg {...shared}>
        <path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6" />
      </svg>
    );
  }

  if (name === "spark") {
    return (
      <svg {...shared}>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
        <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
      </svg>
    );
  }

  return null;
}

function TaskRow({ task, onToggle, onDelete }) {
  return (
    <li className="group flex items-center gap-4 border-b border-stone-100 py-4 last:border-0">
      <button
        aria-label={`${task.completed ? "Mark" : "Complete"} ${task.title}`}
        aria-pressed={task.completed}
        className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition ${
          task.completed
            ? "border-emerald-700 bg-emerald-700 text-white"
            : "border-stone-300 text-transparent hover:border-emerald-700"
        }`}
        onClick={() => onToggle(task)}
        type="button"
      >
        <Icon className="size-4" name="check" />
      </button>
      <span
        className={`min-w-0 flex-1 text-[0.95rem] leading-6 ${
          task.completed ? "text-stone-400 line-through" : "text-stone-800"
        }`}
      >
        {task.title}
      </span>
      <button
        aria-label={`Delete ${task.title}`}
        className="rounded-lg p-2 text-stone-400 opacity-100 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        onClick={() => onDelete(task)}
        type="button"
      >
        <Icon className="size-4" name="trash" />
      </button>
    </li>
  );
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All tasks");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request("/api/tasks");
      setTasks(data.tasks);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const visibleTasks = useMemo(() => {
    if (activeFilter === "To do") {
      return tasks.filter((task) => !task.completed);
    }
    if (activeFilter === "Completed") {
      return tasks.filter((task) => task.completed);
    }
    return tasks;
  }, [activeFilter, tasks]);

  const openCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.length - openCount;

  async function addTask(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || saving) return;

    setSaving(true);
    setError("");
    try {
      const data = await request("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title: trimmedTitle }),
      });
      setTasks((current) => [...current, data.task]);
      setTitle("");
      setActiveFilter("All tasks");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task) {
    setError("");
    try {
      const data = await request(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !task.completed }),
      });
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? data.task : item)),
      );
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function deleteTask(task) {
    setError("");
    try {
      await request(`/api/tasks/${task.id}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f8f5] text-stone-900">
      <header className="border-b border-stone-200/80 bg-[#f8f8f5]">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5 sm:px-8">
          <a
            aria-label="Daymark home"
            className="flex items-center gap-2.5"
            href="/"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
              <Icon className="size-5" name="spark" />
            </span>
            <span className="text-lg font-semibold tracking-tight">daymark</span>
          </a>
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-stone-400">
            Your personal task board
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <section aria-labelledby="page-title">
          <p className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-800">
            <Icon className="size-4" name="spark" />
            A little progress goes a long way
          </p>
          <h1
            className="max-w-xl text-4xl font-semibold leading-[1.12] tracking-[-0.045em] sm:text-5xl"
            id="page-title"
          >
            Make room for
            <br className="hidden sm:block" /> what matters.
          </h1>
          <p className="mt-4 text-base leading-7 text-stone-500">
            One thing at a time. You&apos;ve got this.
          </p>
        </section>

        <section
          aria-label="Task progress"
          className="mt-9 grid grid-cols-2 gap-3"
        >
          <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
            <p className="text-sm text-stone-500">Still to do</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              {openCount}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
            <p className="text-sm text-stone-500">Finished</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              {completedCount}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="tasks-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_8px_32px_-24px_rgba(28,25,23,0.25)]"
        >
          <div className="border-b border-stone-100 p-5 sm:p-6">
            <h2 className="text-lg font-semibold tracking-tight" id="tasks-heading">
              Today&apos;s focus
            </h2>
            <form className="mt-5 flex gap-2" onSubmit={addTask}>
              <label className="sr-only" htmlFor="new-task">
                Add a task
              </label>
              <input
                className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-800/10"
                id="new-task"
                maxLength={120}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What would you like to get done?"
                value={title}
              />
              <button
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!title.trim() || saving}
                type="submit"
              >
                <Icon className="size-4" name="plus" />
                <span className="hidden sm:inline">{saving ? "Adding…" : "Add task"}</span>
                <span className="sm:hidden">{saving ? "…" : "Add"}</span>
              </button>
            </form>
            <div
              aria-label="Filter tasks"
              className="mt-5 flex flex-wrap gap-1"
              role="group"
            >
              {FILTERS.map((filter) => (
                <button
                  aria-pressed={activeFilter === filter}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeFilter === filter
                      ? "bg-emerald-50 text-emerald-900"
                      : "text-stone-500 hover:bg-stone-50 hover:text-stone-800"
                  }`}
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  type="button"
                >
                  {filter}
                  <span className="ml-1.5 text-stone-400">
                    {filter === "All tasks"
                      ? tasks.length
                      : filter === "To do"
                        ? openCount
                        : completedCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              className="mx-5 mt-5 flex items-center justify-between gap-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-6"
              role="alert"
            >
              <span>{error}</span>
              <button
                className="shrink-0 font-medium underline underline-offset-2"
                onClick={loadTasks}
                type="button"
              >
                Retry
              </button>
            </div>
          )}

          <div className="px-5 sm:px-6">
            {loading ? (
              <p aria-live="polite" className="py-10 text-center text-sm text-stone-500">
                Loading your tasks…
              </p>
            ) : visibleTasks.length > 0 ? (
              <ul aria-label="Tasks">
                {visibleTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    onDelete={deleteTask}
                    onToggle={toggleTask}
                    task={task}
                  />
                ))}
              </ul>
            ) : (
              <div className="py-12 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-800">
                  <Icon className="size-5" name="check" />
                </span>
                <p className="mt-4 text-sm font-medium text-stone-800">
                  {tasks.length === 0
                    ? "A fresh start."
                    : activeFilter === "To do"
                      ? "Nothing left on your list."
                      : "Nothing completed just yet."}
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  {tasks.length === 0
                    ? "Add a task above and make today yours."
                    : activeFilter === "To do"
                      ? "Enjoy the breathing room."
                      : "Your finished tasks will show up here."}
                </p>
              </div>
            )}
          </div>
        </section>
        <p className="mt-5 text-center text-xs text-stone-400">
          Small steps, steady progress.
        </p>
      </main>
    </div>
  );
}

export default App;
