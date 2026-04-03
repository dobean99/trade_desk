---
name: git-commit
description: Analyze staged or working-tree changes, detect clean commit boundaries, and generate high-signal Conventional Commit messages with optional commit bodies. Use when the user asks to commit code, write a commit message, summarize git changes, or decide whether changes should be split into multiple commits.
triggers:
  - write commit message
  - generate git commit
  - summarize git changes
  - commit these changes
  - create a commit
  - split these commits
---

# Purpose

Turn repository changes into reviewable commits, not just formatted titles.

# Use When

Use this skill when:
- the user asks for a commit message
- the user asks to commit current changes
- the user asks whether changes should be split
- the user wants a summary of staged or unstaged git work

# Workflow

1. Inspect repository state first:
   - run `git status --short --branch`
   - run `git diff --cached --stat` if staged changes exist
   - run `git diff --stat` if nothing is staged
   - run `git diff --cached --name-only` or `git diff --name-only` for scope detection

2. Check commit hygiene before suggesting a message:
   - flag generated artifacts, build outputs, binaries, caches, local DBs, `.env` files, and core dumps
   - flag unrelated changes mixed into one commit
   - flag unborn repos with no `HEAD`
   - if the change set is noisy, recommend cleanup before commit

3. Decide commit shape:
   - if changes are cohesive, produce one commit
   - if changes are unrelated, produce 2-4 commit suggestions grouped by purpose
   - do not force a single commit when backend, frontend, docs, and infra changes are clearly independent unless they form one feature

4. Derive Conventional Commit fields:
   - choose type and scope from the diff, not from user phrasing alone
   - use the narrowest meaningful scope from changed paths
   - if the change spans the whole app coherently, use `app`
   - see `references/commit-types.md` when type selection is ambiguous

5. Write the message:
   - title format: `<type>(<scope>): <summary>`
   - keep title under 72 chars
   - use imperative mood
   - avoid vague summaries like `update files` or `fix stuff`

6. Write a useful body when needed:
   - 2-4 bullets max
   - each bullet should explain behavior, architecture, or risk
   - do not restate filenames unless they add meaning

# Output Rules

## If the user asked only for a message

Return:

```text
<title>

- bullet
- bullet
```

## If the user asked to actually commit

Return:

```text
- recommended staging note if needed
- final commit message
- exact git commit command to run
```

If the environment allows it and the user asked you to commit, proceed with the git workflow instead of only proposing text.

## If the changes should be split

Return:

```text
Split into multiple commits:

1. <type>(<scope>): <summary>
- bullet
- bullet

2. <type>(<scope>): <summary>
- bullet
- bullet
```

Explain the split in one sentence.

# Guardrails

- Do not suggest committing secrets.
- Do not suggest committing generated artifacts unless the repo convention requires them.
- Call out suspicious files explicitly.
- In unborn repos, avoid commands that require `HEAD` such as `git restore --staged`.
- If there is no coherent message because the diff is mixed, say so and recommend splitting first.

# Heuristics

- Prefer `build(docker)` over `chore` for Dockerfile or Compose changes that affect runtime.
- Prefer `feat(app)` for an initial scaffold that delivers an end-to-end working product.
- Prefer `feat(auth)` or `feat(trade)` when one domain clearly dominates.
- If tests are added alongside a feature, keep them in the same commit unless they validate a separate fix.
- If docs merely describe the code in the same change, keep docs in the same commit.
- If lockfiles changed because dependencies changed, include them with the dependency commit.

# Examples

Input:
Initial full-stack app scaffold with backend, frontend, Docker, tests

Output:

```text
feat(app): scaffold trade journal platform

- add FastAPI backend with auth, CRUD, dashboard, and background jobs
- add React dashboard and authenticated trade workflows
- add Docker Compose, migrations, env template, and tests
```

Input:
Docker Compose and backend container fixes only

Output:

```text
build(docker): fix backend service wiring

- correct compose environment and startup behavior
- align container config with local development flow
```

Input:
Auth bug plus unrelated dashboard CSS changes

Output:

```text
Split into multiple commits:

1. fix(auth): handle expired token redirect
- redirect invalid sessions to login
- prevent stale auth state after 401 responses

2. refactor(frontend): clean up dashboard styling
- simplify layout classes
- remove dead CSS rules
```
