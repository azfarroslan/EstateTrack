import { createFileRoute } from "@tanstack/react-router";
import { TasksWorker } from "@/components/estate/modules/TasksModule";

export const Route = createFileRoute("/_app/worker/tasks")({
  component: TasksWorker,
});
