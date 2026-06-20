import { createFileRoute, redirect } from "@tanstack/react-router";
import { SupervisorDashboardModule } from "@/components/estate/modules/SupervisorDashboardModule";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/_app/supervisor/dashboard")({
  component: SupervisorDashboardModule,
});
