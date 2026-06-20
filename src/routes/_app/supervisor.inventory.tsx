import { createFileRoute } from "@tanstack/react-router";
import { InventoryModule } from "@/components/estate/modules/InventoryModule";

export const Route = createFileRoute("/_app/supervisor/inventory")({
  component: InventoryModule,
});
