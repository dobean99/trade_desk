import { apiClient } from "./api";

export type QueuedJobResponse = {
  task_id: string;
  status: string;
  message: string;
};

export const notificationsApi = {
  async queueWelcomeEmail() {
    const response = await apiClient.post("/notifications/welcome-email");
    return response.data as QueuedJobResponse;
  }
};
