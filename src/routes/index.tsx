import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Shell } from "@/components/estate/Shell";
import { useAuth, useCurrentUser } from "@/lib/auth-store";
import { LoginPage } from "@/components/estate/auth/LoginPage";
import { RegisterPage } from "@/components/estate/auth/RegisterPage";
import { ForgotPasswordPage } from "@/components/estate/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/components/estate/auth/ResetPasswordPage";
import { PendingApprovalPage } from "@/components/estate/auth/StatusPages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EstateTrack — Plantation Management & Workforce Tracking" },
      { name: "description", content: "Digital plantation management, harvest logging, payroll, inventory, and field reporting for Malaysian estates." },
      { property: "og:title", content: "EstateTrack" },
      { property: "og:description", content: "Digital plantation management & workforce tracking system." },
    ],
  }),
  component: Index,
});

function Index() {
  const view = useAuth((s) => s.view);
  const user = useCurrentUser();

  // Auth gate
  if (view === "register") return <RegisterPage />;
  if (view === "forgot") return <ForgotPasswordPage />;
  if (view === "reset") return <ResetPasswordPage />;
  if (view === "pending" || (user && user.status === "pending")) return <PendingApprovalPage />;
  
  if (!user || view === "login") return <LoginPage />;

  // Redirect based on role
  if (user.role === "supervisor") {
    return <Navigate to="/supervisor/dashboard" />;
  }
  
  if (user.role === "worker") {
    return <Navigate to="/worker/dashboard" />;
  }

  return <Navigate to="/dashboard" />;
}
