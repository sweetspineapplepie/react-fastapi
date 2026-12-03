import { useState } from "react";
import { ArrowRight, BookOpen, RotateCcw, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import type { CompleteStory } from "@/types/index";

type StoryGameProps = {
  story: CompleteStory;
  onNewStory?: () => void;
};

export default function StoryGame({ story, onNewStory }: StoryGameProps) {
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [step, setStep] = useState(1);

  const nodeId = currentNodeId ?? story.root_node.id;
  const currentNode = story.all_nodes[nodeId];

  if (!currentNode) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-muted-foreground">Node cerita tidak ditemukan.</p>
        {onNewStory && <Button className="mt-5" onClick={onNewStory}>New story</Button>}
      </div>
    );
  }

  const { is_ending, is_winning_ending } = currentNode;
  const options = !is_ending ? (currentNode.options ?? []) : [];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            <BookOpen className="size-4" /> Interactive story
          </div>
          <h1 className="m-0 break-words text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {story.title}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
          <span className="rounded-full border bg-card px-3 py-1.5">Scene {step}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCurrentNodeId(null);
              setStep(1);
            }}
          >
            <RotateCcw className="size-4" /> Restart
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl">
        <article className="overflow-hidden rounded-3xl border bg-card shadow-lg shadow-primary/5">
          <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-3 sm:px-8">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Scene {step}
            </span>
            {is_ending && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${is_winning_ending ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
                {is_winning_ending && <Trophy className="size-3.5" />}
                {is_winning_ending ? "Winning ending" : "The end"}
              </span>
            )}
          </div>
          <div className="px-5 py-8 sm:px-8 sm:py-12">
            <p className="whitespace-pre-wrap text-lg leading-8 text-foreground sm:text-xl sm:leading-9">
              {currentNode.content}
            </p>
            {is_ending && (
              <p className="mt-6 border-l-2 border-primary/40 pl-4 text-sm leading-6 text-muted-foreground">
                {is_winning_ending
                  ? "Your choices brought this adventure to a triumphant close."
                  : "This is where this path comes to an end."}
              </p>
            )}
          </div>
        </article>

        {is_ending ? (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setCurrentNodeId(null);
                setStep(1);
              }}
            >
              <RotateCcw className="size-4" /> Play again
            </Button>
            {onNewStory && <Button onClick={onNewStory}>Create another story</Button>}
          </div>
        ) : (
          <section className="mt-8">
            <div className="mb-4">
              <h2 className="m-0 text-lg font-semibold text-foreground">Choose what happens next</h2>
              <p className="mt-1 text-sm text-muted-foreground">Each choice takes the story down a different path.</p>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {options.map((option, index) => (
                <button
                  key={`${option.node_id ?? "choice"}-${index}`}
                  type="button"
                  disabled={!option.node_id}
                  onClick={() => {
                    if (!option.node_id) return;
                    setCurrentNodeId(option.node_id);
                    setStep((current) => current + 1);
                  }}
                  className="group flex min-h-24 items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 sm:p-5"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium leading-6 text-foreground sm:text-base">
                    {option.text}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
