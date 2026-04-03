# PR Format

Keep pull requests concise and reviewable.

## Title

- Use imperative mood
- Keep it specific
- Prefer the dominant user-facing change or feature
- Good examples:
  - `Add review management to trade dashboard`
  - `Fix trade export filtering`
  - `Scaffold trade journal platform`

## Description

Use this structure:

```text
## Summary
- short statement of the purpose

## Main Changes
- key behavior or architecture change
- second major change if needed

## Testing
- tests run, or
- `Not run` if no verification was performed
```

## Heuristics

- Summarize outcomes, not filenames.
- Mention migrations, env changes, or background jobs if they affect reviewers.
- If the branch includes both backend and frontend changes for one feature, keep them in one PR summary.
- If the branch is too broad to describe cleanly, call that out before creating the PR.
