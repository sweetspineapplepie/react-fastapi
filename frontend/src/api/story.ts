import { api } from "@/lib/api";
import type { CompleteStory } from "@/types/index";

export const getStory = async (storyId: string): Promise<CompleteStory> => {
  try {
    const response = await api.get<CompleteStory>(
      `/stories/${storyId}/complete`,
    );
    return response.data;
  } catch {
    throw new Error("Data not found");
  }
};
