# Commit Types

Use the smallest correct commit type. Prefer precision over habit.

## Primary Types

- `feat`: user-facing functionality or new API behavior
- `fix`: bug fix, regression fix, or correctness issue
- `refactor`: internal code improvement without intended behavior change
- `test`: tests only, or tests are the primary purpose
- `docs`: documentation only
- `chore`: maintenance work that does not fit a stronger type
- `perf`: measurable performance improvement
- `build`: Docker, packaging, bundling, dependency wiring, or build pipeline changes
- `ci`: CI workflow and automation changes

## Scope Hints

Choose the narrowest meaningful scope from changed paths or feature boundaries.

- `auth`: login, signup, JWT, sessions, permissions
- `trade`: trade CRUD, filters, trade forms, exports
- `review`: review workflows or review API/UI
- `dashboard`: stats, charts, summaries, overview pages
- `frontend`: broad UI work without one dominant feature
- `backend`: broad API or service work without one dominant feature
- `db`: migrations, schema, persistence layer changes
- `docker`: Dockerfile, Compose, container runtime wiring
- `app`: one coherent change spanning the full stack

## Tie-Breakers

- If a Docker or Compose change affects runtime behavior, prefer `build(docker)`.
- If an initial scaffold creates a working product, prefer `feat(app)`.
- If dependencies changed for a feature, keep the lockfile in the same commit.
- If docs only explain the same feature diff, keep them in that feature commit.
- If the diff mixes unrelated concerns, split it before choosing a title.
