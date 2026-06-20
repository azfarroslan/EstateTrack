import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Fetch all harvest logs
export const getHarvestLogs = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      // JOIN with users to get worker name (workers now sign up as users)
      const [rows]: any = await db.execute(`
        SELECT h.*, u.full_name as worker_name, p.name as plot_name, t.title as task_title 
        FROM harvest_logs h
        LEFT JOIN users u ON h.worker_id = u.id
        JOIN plots p ON h.plot_id = p.id
        LEFT JOIN tasks t ON h.task_id = t.id
        ORDER BY h.logged_at DESC
      `);
      return { ok: true, harvests: rows };
    } catch (error) {
      console.error("Database GetHarvestLogs Error:", error);
      return { ok: false, error: "Failed to fetch harvest logs." };
    }
  });

// Add a new harvest log
export const addHarvestLog = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      worker_id: z.number().nullable().optional(),
      plot_id: z.number(),
      task_id: z.number().nullable().optional(), // NEW: Support task linkage
      weight_kg: z.number().positive(),
      bunch_count: z.number().int().positive(),
      supervisor: z.string(),
      latitude: z.number().nullable().optional(),
      longitude: z.number().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const wid = data.worker_id ?? null;
      const tid = data.task_id ?? null;
      const lat = data.latitude ?? null;
      const lng = data.longitude ?? null;
      
      const [result]: any = await db.execute(
        'INSERT INTO harvest_logs (worker_id, plot_id, task_id, weight_kg, bunch_count, supervisor, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [wid, data.plot_id, tid, data.weight_kg, data.bunch_count, data.supervisor, lat, lng]
      );
      return { ok: true, harvestId: result.insertId };
    } catch (error) {
      console.error("Database AddHarvestLog Error:", error);
      return { ok: false, error: "Failed to save harvest log." };
    }
  });
