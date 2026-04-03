import { apiClient, authHeaders } from "./api";

export type QueuedJobResponse = {
  task_id: string;
  status: string;
  message: string;
};

export const notificationsApi = {
  async queueWelcomeEmail(token: string) {
    const response = await apiClient.post("/notifications/welcome-email", undefined, authHeaders(token));
    return response.data as QueuedJobResponse;
  }
};
