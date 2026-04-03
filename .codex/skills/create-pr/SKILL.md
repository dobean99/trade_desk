---
name: create-pr
description: Orchestrate the full branch to commit to pull request workflow. When invoked from a default branch, ask the user for a branch name, create and push the branch, generate and show the commit message before committing, then generate and show the PR title and description, ask exactly "Do you want to create this pull request?", and only create the PR after explicit confirmation.
triggers:
  - create pr
  - create pull request
  - open a pr
  - open pull request
  - make a pr
  - submit this branch
  - create-pr
---

# Purpose

Handle the full task shipping flow from branch creation through commit and pull request creation, with explicit previews before the commit and PR steps.

# Use When

Use this skill when:
- the user asks to create a PR after completing a task
- the user wants help shipping local changes from the current repo
- the workflow should include branch creation, commit generation, and PR creation

# Workflow

1. Inspect Git state first:
   - run `git status --short --branch`
   - run `git remote -v`
   - identify the current branch
   - determine the likely base branch, usually `master` or `main`

2. Handle branch creation:
   - if the current branch is the default branch, ask the user for a branch name
   - do not invent the branch name when the user asked to provide it
   - create the branch and switch to it
   - push the branch and set upstream before the PR step
   - if the current branch is already a feature branch, keep using it unless the user asks otherwise

3. Prepare the commit:
   - inspect the staged or working-tree diff
   - generate a Conventional Commit message using the same standards as the `git-commit` skill
   - show the generated commit title and body to the user before committing
   - ask for confirmation before creating the commit if the user did not already clearly authorize the commit step
   - if the user confirms, stage the intended files, commit, and push the branch

4. Prepare the PR:
   - compare the current branch against the base branch
   - review changed files and commit summaries
   - generate a concise PR title grounded in the actual diff
   - generate a short PR description using the format in `references/pr-format.md`
   - prefer concrete behavior summaries over file inventories

5. Show the generated PR title and description to the user before creating anything.

6. Ask exactly:
   - `Do you want to create this pull request?`

7. Only continue if the user explicitly confirms.
   - acceptable confirmations include `yes`, `y`, `confirm`, or an equivalent clear approval
   - if the user declines or gives an ambiguous response, stop without creating the PR

8. Create the PR:
   - use GitHub tools to create the PR against the chosen base branch
   - prefer non-draft PRs unless the user asked for draft

# Guardrails

- Never create the branch, commit, or PR silently when the skill is presenting a preview step.
- Never create the PR before showing the generated title and description.
- Never skip the confirmation question for the PR step.
- If there is no remote or no GitHub repo, stop and say what is missing.
- If the worktree is dirty in a way that would pull unrelated files into the commit, call that out before committing.
- If the branch has no meaningful diff versus the base branch, do not create the PR.
- Do not invent a base branch; inspect the repo first.

# Output Rules

## Branch step

If the current branch is the default branch, ask for the branch name plainly and wait for the answer.

## Commit preview

Before committing, return:

```text
Commit Message:
<title>

<body>
```

If confirmation is needed, ask for it directly after the preview.

## PR preview

Before PR creation, return:

```text
PR Title:
<title>

PR Description:
<body>

Do you want to create this pull request?
```

## After confirmation

Create the PR and then return:

```text
Created pull request:
<url>
```

# Notes

- If the repo owner and name can be derived from `origin`, use them directly.
- If the branch is not pushed, push it before the PR step.
- If there are no commits on the feature branch yet, the commit step comes before PR generation.
- Keep the PR summary compact and reviewer-oriented.
