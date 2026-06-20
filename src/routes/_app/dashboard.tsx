import { createFileRoute, redirect } from "@tanstack/react-router";
import { DashboardModule } from "@/components/estate/modules/DashboardModule";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/_app/dashboard")({
  component: DashboardModule,
});
