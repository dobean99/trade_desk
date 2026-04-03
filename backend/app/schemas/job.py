from pydantic import BaseModel


class QueuedJobResponse(BaseModel):
    task_id: str
    status: str = "queued"
    message: str
