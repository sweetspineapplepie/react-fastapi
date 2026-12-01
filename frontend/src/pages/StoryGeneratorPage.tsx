import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as z from "zod";
import { createStoryJob, getStoryJob } from "@/api/jobs";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BookOpen, Sparkles } from "lucide-react";
import { showErrorToast, showValidationErrorToast } from "@/lib/error-toast";

const formSchema = z.object({
  theme: z
    .string()
    .min(3, "Theme must be at least 3 characters.")
    .max(100, "Theme must be at most 100 characters."),
});

export default function StoryGeneratorPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      theme: "",
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsSubmitting(true);

    try {
      let job = await createStoryJob(data.theme);
      if (!job.job_id) throw new Error("The server did not return a job ID");
      const jobId = job.job_id;

      for (let attempt = 0; attempt < 180; attempt += 1) {
        if (job.status === "completed" && job.story_id) {
          navigate(`/stories/${job.story_id}`);
          return;
        }
        if (job.status === "failed") {
          throw new Error(job.error || "Story generation failed");
        }

        await new Promise((resolve) => window.setTimeout(resolve, 1000));
        job = await getStoryJob(jobId);
      }

      throw new Error("Story generation is taking too long. Please try again.");
    } catch (error) {
      showErrorToast(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function onInvalidSubmit(
    errors: typeof form.formState.errors,
  ) {
    for (const error of Object.values(errors)) {
      if (typeof error.message === "string") {
        showValidationErrorToast(error.message);
      }
    }
  }

  return (
    <main className="relative isolate flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[-18rem] size-[38rem] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-[-20rem] right-[-8rem] size-[30rem] rounded-full bg-violet-400/10 blur-3xl" />
      </div>
      <div className="grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <section className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <Sparkles className="size-3.5 text-primary" />
            Interactive stories, made for you
          </div>
          <h1 className="m-0 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Your next great adventure starts with an idea.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-muted-foreground lg:mx-0 sm:text-lg">
            Choose a theme and step into a branching story where every decision
            shapes what happens next.
          </p>
        </section>

        <Card className="mx-auto w-full max-w-lg border bg-card shadow-xl shadow-primary/5">
          <CardHeader className="gap-3 p-6 sm:p-8">
            <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="size-5" />
            </div>
            <div className="space-y-1.5">
              <CardTitle className="text-xl font-semibold">Create your story</CardTitle>
              <CardDescription>
                Give your adventure a starting point. The story will be ready in a moment.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">
            <form
              id="form-rhf-input"
              onSubmit={form.handleSubmit(onSubmit, onInvalidSubmit)}
            >
              <FieldGroup>
                <Controller
                  name="theme"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <label htmlFor="form-rhf-input-theme" className="text-sm font-medium text-foreground">
                        Story theme
                      </label>
                      <Input
                        {...field}
                        id="form-rhf-input-theme"
                        aria-invalid={fieldState.invalid}
                        placeholder="A lost city beneath the ocean"
                        autoComplete="off"
                        className="h-12 rounded-xl px-3"
                      />
                      <Button
                        type="submit"
                        form="form-rhf-input"
                        disabled={isSubmitting}
                        className="mt-2 h-11 w-full rounded-xl"
                      >
                        <Sparkles className="size-4" />
                        {isSubmitting ? "Creating your story…" : "Generate story"}
                      </Button>
                    </Field>
                  )}
                />
              </FieldGroup>
            </form>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Your choices will guide the story from one scene to the next.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
