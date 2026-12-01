import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

export function LoadingStatus() {
  return (
    <Badge variant="outline">
      <Spinner data-icon="inline-start" />
      Processing
    </Badge>
  );
}
