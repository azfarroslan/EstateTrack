import { createFileRoute } from "@tanstack/react-router";
import { TasksSupervisor } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/supervisor/tasks")({
  component: TasksSupervisor,
});
