import { createFileRoute } from "@tanstack/react-router";
import { PayrollModule } from "@/components/estate/modules/PayrollModule";

export const Route = createFileRoute("/_app/payroll")({
  component: PayrollModule,
});
