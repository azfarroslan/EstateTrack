import { createFileRoute } from "@tanstack/react-router";
import { WorkersModule } from "@/components/estate/modules/WorkersModule";

export const Route = createFileRoute("/_app/workers")({
  component: WorkersModule,
});
