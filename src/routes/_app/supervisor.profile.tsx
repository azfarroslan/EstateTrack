import { createFileRoute, redirect } from "@tanstack/react-router";
import { SupervisorProfileModule } from "@/components/estate/modules/SupervisorProfileModule";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/_app/supervisor/profile")({
  beforeLoad: () => {
    const user = useAuth.getState().currentUser;
    if (user?.role !== "supervisor") {
      throw redirect({ to: "/" });
    }
  },
  component: SupervisorProfileModule,
});
