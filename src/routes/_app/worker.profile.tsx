import { createFileRoute } from "@tanstack/react-router";
import { WorkerProfileModule } from "@/components/estate/modules/WorkerProfileModule";

export const Route = createFileRoute("/_app/worker/profile")({
  component: WorkerProfileModule,
});
