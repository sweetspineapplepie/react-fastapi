import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";

export function showErrorToast(error: unknown) {
  toast.add({
    title: "Error",
    description:
      typeof error === "string" ? error : getApiErrorMessage(error),
    type: "error",
  });
}

export function showValidationErrorToast(message: string) {
  toast.add({
    title: "Check your input",
    description: message,
    type: "error",
  });
}
