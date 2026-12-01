import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { showErrorToast } from "@/lib/error-toast";

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => showErrorToast(error),
  }),
  mutationCache: new MutationCache({
    onError: (error) => showErrorToast(error),
  }),
});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <StrictMode>
        <App />
      </StrictMode>
    </BrowserRouter>
  </QueryClientProvider>,
);
// main.tsx
