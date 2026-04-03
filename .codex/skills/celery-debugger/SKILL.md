---
name: celery-debugger
description: Debug Celery + Redis issues
triggers:
  - celery not working
  - redis connection error
---

# Steps
- check Redis host (NOT localhost)
- check broker URL
- ensure worker is running