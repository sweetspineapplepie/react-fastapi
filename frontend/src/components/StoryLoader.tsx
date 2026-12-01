import { getStory } from "@/api/story";
import { useParams, useNavigate } from "react-router-dom";
import { LoadingStatus } from "./LoadingStatus";

import { useQuery } from "@tanstack/react-query";
import { Button } from "./ui/button";
import StoryGame from "./StoryGame";

export default function StoryLoader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: story, isLoading, error } = useQuery({
    queryKey: ["story", id],
    queryFn: () => getStory(id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <LoadingStatus />;

  if (error || !story) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <h2>Story not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Check the error notification for details.
        </p>
        <Button className="mt-5" onClick={() => navigate("/")}>Go to story generator</Button>
      </main>
    );
  }

  return (
    <div className="w-full">
      <StoryGame story={story } onNewStory={() => navigate("/")} />
    </div>
  );
}
