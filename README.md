# TradeDesk

Mini SaaS trade journal built with FastAPI, React, PostgreSQL, and Docker.

## Features

- Email/password signup and login with JWT auth
- Trade CRUD with filters and pagination
- Dashboard stats for P&L and win rate
- Redis + Celery background job for welcome emails
- PostgreSQL persistence with Alembic migrations
- Docker Compose local environment

## Stack

- Backend: FastAPI, SQLAlchemy, Alembic
- Frontend: React, Vite, TypeScript
- Database: PostgreSQL
- Async jobs: Celery, Redis
- Containers: Docker Compose

## Run

1. Copy `.env.example` to `.env`.
2. Start the stack:

```bash
docker compose up --build
```

3. Apply migrations in a second terminal:

```bash
docker compose exec backend alembic upgrade head
```

4. Open:

- Frontend: `http://localhost:5173`
- Backend docs: `http://localhost:8000/docs`

5. From the dashboard, use `Send welcome email` to enqueue the example Celery task.

## Local Development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Tests

### Backend

```bash
cd backend
pytest
```

### Frontend

```bash
cd frontend
npm test
```
