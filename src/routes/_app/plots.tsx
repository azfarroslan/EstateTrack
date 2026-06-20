import { createFileRoute } from "@tanstack/react-router";
import { PlotsModule } from "@/components/estate/modules/PlotsModule";

export const Route = createFileRoute("/_app/plots")({
  component: PlotsModule,
});
