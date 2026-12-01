import { lazy, Suspense } from "react";
import { BookOpen, Bot, Files, Sparkles } from "lucide-react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toast";

const StoryGeneratorPage = lazy(() => import("@/pages/StoryGeneratorPage"));
const ChatPage = lazy(() => import("@/pages/ChatPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage"));
const StoryLoader = lazy(() => import("./components/StoryLoader"));

function App() {
  return (
    <Toaster>
      <div className="min-h-screen bg-background">
        <nav className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              className="flex shrink-0 items-center gap-2.5 font-semibold text-foreground no-underline"
              to="/"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
              </span>
              <span>Story Studio</span>
            </Link>
            <div className="flex items-center gap-1 overflow-x-auto text-sm">
              {[
                {
                  to: "/",
                  label: "Story generator",
                  icon: BookOpen,
                  end: true,
                },
                { to: "/chat", label: "Chatbot", icon: Bot },
                { to: "/documents", label: "Documents", icon: Files },
              ].map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 transition-colors ${isActive ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`
                  }
                >
                  <Icon className="size-4" />
                  <span className="hidden sm:inline">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </nav>
        <Suspense
          fallback={
            <main
              className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6"
              aria-busy="true"
            >
              <p className="text-sm text-muted-foreground">Loading page...</p>
            </main>
          }
        >
          <Routes>
            <Route path="/" element={<StoryGeneratorPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/stories/:id" element={<StoryLoader />} />
            <Route
              path="*"
              element={
                <main className="mx-auto max-w-xl p-6 text-left">
                  <h1>Page not found</h1>
                  <Link
                    to="/"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Back to story generator
                  </Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </div>
    </Toaster>
  );
}

export default App;
