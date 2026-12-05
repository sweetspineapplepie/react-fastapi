import { lazy, Suspense } from "react";
import {
  ArrowUpRight,
  Bot,
  Files,
  Sparkles,
} from "lucide-react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toast";

const PortfolioPage = lazy(() => import("@/pages/PortfolioPage"));
const StoryGeneratorPage = lazy(() => import("@/pages/StoryGeneratorPage"));
const ChatPage = lazy(() => import("@/pages/ChatPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage"));
const StoryLoader = lazy(() => import("./components/StoryLoader"));

function App() {
  return (
    <Toaster>
      <div className="min-h-screen bg-background">
        <nav className="sticky top-0 z-30 border-b border-neutral-200/80 bg-[#faf9f6]/90 backdrop-blur">
          <div className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              className="flex shrink-0 items-center gap-2.5 font-semibold text-foreground no-underline"
              to="/"
            >
              <span className="grid size-9 place-items-center rounded-full bg-[#d7f36a] text-neutral-900">
                <span className="text-xs font-bold tracking-tight">TS</span>
              </span>
              <span className="text-sm tracking-tight">Taopan Setiaji</span>
            </Link>
            <div className="flex items-center gap-1 overflow-x-auto text-sm sm:gap-2">
              <a
                href="/#about"
                className="hidden shrink-0 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
              >
                About
              </a>
              <a
                href="/#experience"
                className="hidden shrink-0 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
              >
                Experience
              </a>
              <a
                href="/#projects"
                className="hidden shrink-0 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
              >
                Projects
              </a>
              {[
                { to: "/chat", label: "Chat", icon: Bot },
                { to: "/documents", label: "Docs", icon: Files },
              ].map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 transition-colors sm:px-3 ${isActive ? "bg-neutral-200/70 font-medium text-foreground" : "text-muted-foreground hover:bg-neutral-200/50 hover:text-foreground"}`
                  }
                >
                  <Icon className="size-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <NavLink
                to="/story-generator"
                className={({ isActive }) =>
                  `ml-1 flex shrink-0 items-center gap-1.5 rounded-full bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-700 sm:px-4 sm:text-sm ${isActive ? "ring-2 ring-[#d7f36a] ring-offset-2" : ""}`
                }
              >
                <Sparkles className="size-3.5" />
                <span className="hidden sm:inline">Story generator</span>
                <span className="sm:hidden">Story</span>
                <ArrowUpRight className="hidden size-3.5 sm:block" />
              </NavLink>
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
            <Route path="/" element={<PortfolioPage />} />
            <Route path="/story-generator" element={<StoryGeneratorPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/document" element={<DocumentsPage />} />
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
                    Back to portfolio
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
