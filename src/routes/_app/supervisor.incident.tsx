import { createFileRoute } from "@tanstack/react-router";
import { IncidentQuickFlag } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/supervisor/incident")({
  component: IncidentQuickFlag,
});
