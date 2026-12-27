# Daymark task board

Daymark is a small task board built with **React + Vite + Tailwind CSS** and a **Python Flask** API backed by SQLite. Add tasks, mark them complete or reopen them, filter the list, and delete tasks. See [`docs/api-contract.md`](docs/api-contract.md) for the API.

## Run locally

In one terminal, install the Python dependencies and start Flask:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
python backend/app.py
```

In another terminal, install the frontend dependencies and start Vite:

```bash
cd frontend
npm ci
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` requests to Flask on `127.0.0.1:5000`. Task data is stored in `backend/tasks.sqlite3`.

## Run tests and build

```bash
# From the repository root, with the virtual environment active
python -m pytest

# From frontend/
npm test
npm run build
```

## Copilot agent workflow

The repository also contains a coordinated set of Copilot custom agents in `.github/agents/`. They describe specialist roles, tools, and instructions; they do not run automatically.

## Agents and sequence

`web-app-dev` is the coordinator. Ask it to build a feature, for example:

> Use the web-app-dev agent to build a task board where I can view tasks, add a task, and mark a task complete. Follow the repository instructions and run the tests.

It must perform these dependent stages in order:

1. **`frontend-builder`** builds the React UI with Tailwind CSS and Vite, and maintains `docs/api-contract.md`.
2. **`python-api-builder`** reads that contract and implements matching endpoints with Flask.
3. **`test-engineer`** tests the combined React frontend and Flask API after both implementation stages finish.
4. The coordinator reviews results and summarizes checks and remaining gaps.

These stages are intentionally sequential: the API depends on the frontend contract, and testing depends on both implementations. The coordinator's prompt enforces that order when the Copilot host supports custom-agent delegation. If it does not, the coordinator is instructed to carry out the same stages itself. You can also select each specialist manually and prompt them in the order above.

## What the tools do

The `tools` frontmatter field limits which capabilities a profile can use. This example uses common aliases; exact underlying tools depend on the Copilot host.

| Alias | How it helps in this workflow |
| --- | --- |
| `read` | Inspect existing code, tests, and the API contract before making changes. |
| `search` | Find routes, components, conventions, and tests without reading every file. |
| `edit` | Create or update the files within that agent's responsibility. |
| `execute` | Run the app's test, lint, build, or other verification commands. |
| `agent` | Lets the coordinator delegate a stage to another custom agent where supported. |

Giving each specialist only the tools it needs helps keep work focused. The API agent, for example, is told to use the frontend's contract instead of independently inventing an interface. Test results are useful feedback, but the coordinator must still inspect them and report failures accurately.

## Message starts and hooks

There is no shared `message_start` property in a `.agent.md` profile. The YAML frontmatter configures the agent's identity, tools, and other supported settings; the text below it is the agent's instructions. Each user prompt starts or continues a conversation with the selected Copilot agent, and tools run only when that agent calls them.

If by “message start” you mean running code on a conversation or tool lifecycle event, that is a separate hooks feature and its configuration is specific to the Copilot client and version. It is not how these three implementation stages are sequenced. Here, the coordinator instructions establish the sequence explicitly.

## Files

- `.github/copilot-instructions.md` — shared project conventions.
- `.github/agents/web-app-dev.agent.md` — coordinating developer.
- `.github/agents/frontend-builder.agent.md` — UI and API contract specialist.
- `.github/agents/python-api-builder.agent.md` — Python endpoint specialist.
- `.github/agents/test-engineer.agent.md` — verification specialist.

## References

- [GitHub Copilot custom agents](https://docs.github.com/en/copilot/concepts/customizations/custom-agents)
- [Custom agents configuration and tool aliases](https://docs.github.com/en/copilot/reference/custom-agents-configuration)
- [Creating and using custom agents in Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli)
