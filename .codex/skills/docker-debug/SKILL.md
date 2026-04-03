---
name: docker-debugger
description: Diagnose Docker and Docker Compose failures such as containers not starting, crash loops, stale builds, bad environment wiring, port conflicts, dependency readiness problems, and service-to-service networking issues. Use when the user reports Docker errors, container exits, compose services not talking to each other, or app changes not appearing in running containers.
---

# Docker Debugger

Use this skill for generic Docker and Docker Compose troubleshooting. Keep repo-specific restart or migration rules outside this skill.

## Workflow

1. Start with status, not guesses.
   - Run `docker compose ps -a`
   - Identify which service is `exited`, `restarting`, missing, or unhealthy

2. Read the failing service logs next.
   - Run `docker compose logs <service> --tail=200`
   - If multiple services are coupled, inspect the direct dependency too
   - Prioritize the first real stack trace or startup error, not repeated noise

3. Classify the failure before changing anything.
   - Build failure: dependency install, Dockerfile, missing files, TypeScript compile error
   - Runtime crash: exception on boot, bad env var, missing migration, bad command
   - Connectivity issue: wrong host, wrong port, service not ready, network alias confusion
   - Stale app issue: code changed but running container still serves old build

4. Apply the smallest correct fix.
   - Restart when code is mounted and the process needs to reload
   - Rebuild only when the image inputs changed
   - Run migrations when schema and code are out of sync
   - Fix configuration instead of retrying when env or service names are wrong

5. Re-verify after the fix.
   - Re-run `docker compose ps -a`
   - Re-check logs if the service is still unstable
   - Confirm the expected port or endpoint is actually live

## Fast Checks

### Container exited or crash looping
- Inspect `docker compose ps -a`
- Inspect `docker compose logs <service> --tail=200`
- Look for:
  - import or module errors
  - missing executable or bad command
  - migration/database errors
  - invalid environment parsing
  - syntax/build failures

### Changes not showing up
- Check whether the app runs from a dev server or a built static bundle
- If source files are mounted and a dev server is expected, prefer restart over rebuild
- If the image bakes assets at build time, rebuild the affected service
- Check browser caching only after confirming the container is serving current code

### Service cannot reach another service
- In containers, prefer Compose service names over `localhost`
- Verify target host, port, and env vars
- Confirm the dependency container is actually up
- Check startup ordering and readiness assumptions

### Port not reachable from host
- Check published ports in `docker compose ps`
- Check for host port conflicts
- Confirm the process listens on `0.0.0.0`, not only `127.0.0.1`

### App fails after schema changes
- Suspect missing migrations or schema drift
- Check the app logs for missing table/column errors
- Apply the migration path before debugging unrelated code

## Decision Rules

- Use `restart` when:
  - code is volume-mounted
  - the process needs to pick up source or config changes
  - dependencies and image layers did not change

- Use `up -d --build <service>` when:
  - `Dockerfile` changed
  - dependency manifests changed and are installed at build time
  - frontend/backend assets are baked into the image
  - the running container is serving an old built artifact

- Suspect configuration when:
  - parsing errors mention env vars
  - the app points to `localhost` inside Docker
  - CORS, database URL, Redis URL, or API base URL differs between host and container contexts

## Common Root Causes

- Wrong service host such as `localhost` instead of Compose service name
- Missing or malformed env vars
- Container command points to the wrong startup mode
- Dependency service is up but not ready
- Image built from stale source or wrong base image
- Schema changes applied in code but not in the database
- Frontend built statically while the user expects hot reload

## Output Expectations

When using this skill, report:
- which service failed
- the likely root cause
- the minimal fix applied or recommended
- the verification result after the fix
