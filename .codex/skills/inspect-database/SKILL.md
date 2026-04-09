---
name: inspect-database
description: Inspect saved database tables and rows for the TradeDesk app, including full dumps, row counts, and table-specific filters.
---

# Inspect Database

Use this skill when the user wants to see what is saved in the database, list every table, inspect rows, or confirm that records persisted correctly.

## Workflow

1. Prefer the bundled script at `scripts/list_database.py`.
2. Run it from the repo root with the backend virtualenv so it uses the app's real `APP_DATABASE_URL`.
3. Start with the full dump when the user says "show all saved data".
4. If the output is too large, narrow it with `--table`.
5. Summarize counts first, then highlight notable rows.

## Safety

- Redact sensitive auth fields by default.
- Only show password hashes when the user explicitly asks for them.

## Common Commands

```bash
PYTHONPATH=backend backend/.venv/bin/python .codex/skills/inspect-database/scripts/list_database.py
```

```bash
PYTHONPATH=backend backend/.venv/bin/python .codex/skills/inspect-database/scripts/list_database.py --show-sensitive
```
