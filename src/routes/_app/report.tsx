import { createFileRoute } from "@tanstack/react-router";
import { ActivityReport } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/report")({
  component: ActivityReport,
});
