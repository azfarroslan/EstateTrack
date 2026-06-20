import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsModule } from "@/components/estate/modules/ApprovalsModule";

export const Route = createFileRoute("/_app/approvals")({
  component: ApprovalsModule,
});
