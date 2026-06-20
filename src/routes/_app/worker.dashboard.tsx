import { createFileRoute, redirect } from "@tanstack/react-router";
import { WorkerDashboardModule } from "@/components/estate/modules/WorkerDashboardModule";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/_app/worker/dashboard")({
  beforeLoad: () => {
    const user = useAuth.getState().currentUser;
    if (user?.role !== "worker") {
      throw redirect({ to: "/" });
    }
  },
  component: WorkerDashboardModule,
});
