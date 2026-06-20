import { createFileRoute } from "@tanstack/react-router";
import { IncidentsAdmin } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/incidents")({
  component: IncidentsAdmin,
});
