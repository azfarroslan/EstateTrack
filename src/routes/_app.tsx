import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { Shell } from "@/components/estate/Shell";
import { useCurrentUser } from "@/lib/auth-store";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const user = useCurrentUser();

  if (!user) {
    return <Navigate to="/" />;
  }

  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}
