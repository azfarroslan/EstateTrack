import { createFileRoute } from "@tanstack/react-router";
import { HarvestAdmin } from "@/components/estate/modules/HarvestModule";

export const Route = createFileRoute("/_app/harvest")({
  component: HarvestAdmin,
});
