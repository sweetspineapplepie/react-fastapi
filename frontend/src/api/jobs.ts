import { api } from "@/lib/api";

export type StoryJob = {
  job_id: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  story_id: string | null;
  error: string | null;
};

export async function createStoryJob(theme: string): Promise<StoryJob> {
  const response = await api.post<StoryJob>("/stories/create", { theme });
  return response.data;
}

export async function getStoryJob(jobId: string): Promise<StoryJob> {
  const response = await api.get<StoryJob>(`/jobs/${jobId}`);
  return response.data;
}
