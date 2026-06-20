import { createFileRoute } from "@tanstack/react-router";
import { TasksAdmin } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/tasks")({
  component: TasksAdmin,
});
