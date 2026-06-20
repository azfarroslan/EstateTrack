import { create } from "zustand";

export type Role = "admin" | "supervisor";

export interface Plot {
  id: number;
  code: string;
  name: string;
  hectares: number;
}

export interface Worker {
  id: number;
  full_name: string;
  id_passport: string;
  nationality: string;
  plot_ids: number[]; // pivot plot_worker
  archived: boolean;
}

export interface HarvestLog {
  id: number;
  worker_id: number;
  plot_id: number;
  weight_kg: number;
  bunch_count: number;
  logged_at: string;
  supervisor: string;
  worker_name?: string;
  plot_name?: string;
  latitude?: number;
  longitude?: number;
}

export interface InventoryItem {
  id: number;
  name: string;
  category: "Fertilizer" | "Pesticide" | "Hardware Tool";
  quantity: number;
  unit: string;
  min_threshold: number;
}

export interface Task {
  id: number;
  title: string;
  type: "Weeding" | "Fertilizing" | "Pruning" | "Spraying";
  plot_id: number;
  assigned_to: string; // supervisor name
  due_date: string;
  status: "Pending" | "Completed";
  completed_at: string | null;
}

export interface Incident {
  id: number;
  plot_id: number;
  type: "Pest Outbreak" | "Weather Damage" | "Broken Tools" | "Other";
  notes: string;
  reported_by: string;
  reported_at: string;
}

interface EstateState {
  role: Role;
  activeSupervisorPlotId: number;
  ratePerKg: number;
  plots: Plot[];
  setRole: (r: Role) => void;
  setActivePlot: (id: number) => void;
  setPlots: (plots: Plot[]) => void;
}

export const useEstate = create<EstateState>((set) => ({
  role: "admin",
  activeSupervisorPlotId: 0,
  ratePerKg: 0.42,
  plots: [], // Start with empty plots, will be loaded from MySQL
  setRole: (r) => set({ role: r }),
  setActivePlot: (id) => set({ activeSupervisorPlotId: id }),
  setPlots: (plots) => set({ plots }),
}));

export const formatMYR = (n: number) =>
  new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(n);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
