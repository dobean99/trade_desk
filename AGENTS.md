/plan

🎯 Goal:
Build a full-stack web application.

🧱 Tech Stack:
- Backend: FastAPI (Python)
- Frontend: React + Vite
- Database: PostgreSQL
- ORM: SQLAlchemy
- Async tasks: Celery + Redis
- Deployment: Docker Compose

📦 Features:
- User authentication (JWT)
- CRUD (create/read/update/delete)
- API pagination & filtering
- Error handling & validation
- Background job (example: send email)
- Basic dashboard UI

📁 Architecture:
Backend:
- app/
  - api/
  - services/
  - repositories/
  - models/
  - schemas/

Frontend:
- pages/
- components/
- services/api

⚙️ Rules:
- Follow clean architecture (router → service → repository)
- Use Pydantic for validation
- Use environment variables (NO hardcoding)
- Use async where needed
- Frontend should call API via service layer

🔁 Dev Loop:
- After backend Python code changes, restart `backend` with `docker compose restart backend`
- After adding or changing Alembic migrations, run `docker compose exec backend alembic upgrade head`, then restart `backend`
- After frontend UI changes in `frontend/src/*`, do not rebuild; rely on Vite hot reload
- After frontend dependency changes in `frontend/package.json`, restart `frontend`
- After `Dockerfile` or `docker-compose.yml` changes, rebuild the affected service with `docker compose up -d --build <service>`
- Before closing a backend feature, run the relevant backend tests in the container
- Before closing a frontend feature, run `npm test` in `frontend`

🐳 Docker:
- backend, frontend, db, redis, celery
- services communicate via service names

🧪 Testing:
- Add at least 1 test per feature

✅ Definition of Done:
- All services run via docker compose
- API works correctly
- Frontend can interact with backend
- No runtime errors

📌 Output format:
1. Step-by-step plan
2. File structure
3. Code implementation by module
4. Run instructions
