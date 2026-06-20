import { createFileRoute } from "@tanstack/react-router";
import { HarvestSupervisor } from "@/components/estate/modules/HarvestModule";

export const Route = createFileRoute("/_app/supervisor/harvest")({
  component: HarvestSupervisor,
});
