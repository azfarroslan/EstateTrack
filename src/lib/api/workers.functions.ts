import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Fetch all workers
export const getWorkers = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT * FROM workers');
      
      // Fetch ALL plot assignments in ONE query instead of a loop
      const [plotAssignments]: any = await db.execute('SELECT worker_id, plot_id FROM plot_worker');
      
      // Map assignments in memory
      const workersWithPlots = rows.map((worker: any) => {
        return {
          ...worker,
          plot_ids: plotAssignments
            .filter((pa: any) => pa.worker_id === worker.id)
            .map((pa: any) => pa.plot_id)
        };
      });

      return { ok: true, workers: workersWithPlots };
    } catch (error) {
      console.error("Database GetWorkers Error:", error);
      return { ok: false, error: "Failed to fetch workers." };
    }
  });

// Add a new worker
export const addWorker = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      full_name: z.string().min(1),
      id_passport: z.string().min(1),
      nationality: z.string().min(1),
      plot_ids: z.array(z.number()),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      // Insert worker
      const [result]: any = await db.execute(
        'INSERT INTO workers (full_name, id_passport, nationality) VALUES (?, ?, ?)',
        [data.full_name, data.id_passport, data.nationality]
      );
      
      const workerId = result.insertId;

      // Insert plot assignments
      for (const plotId of data.plot_ids) {
        await db.execute(
          'INSERT INTO plot_worker (worker_id, plot_id) VALUES (?, ?)',
          [workerId, plotId]
        );
      }

      return { ok: true, workerId };
    } catch (error) {
      console.error("Database AddWorker Error:", error);
      return { ok: false, error: "Failed to add worker." };
    }
  });

// Archive a worker
export const archiveWorker = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('UPDATE workers SET archived = TRUE WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database ArchiveWorker Error:", error);
      return { ok: false, error: "Failed to archive worker." };
    }
  });

// Unarchive a worker
export const unarchiveWorker = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('UPDATE workers SET archived = FALSE WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database UnarchiveWorker Error:", error);
      return { ok: false, error: "Failed to unarchive worker." };
    }
  });

// Update a worker
export const updateWorker = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      full_name: z.string().min(1),
      id_passport: z.string().min(1),
      nationality: z.string().min(1),
      plot_ids: z.array(z.number()),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      // Update worker basic info
      await db.execute(
        'UPDATE workers SET full_name = ?, id_passport = ?, nationality = ? WHERE id = ?',
        [data.full_name, data.id_passport, data.nationality, data.id]
      );

      // Refresh plot assignments
      await db.execute('DELETE FROM plot_worker WHERE worker_id = ?', [data.id]);
      for (const plotId of data.plot_ids) {
        await db.execute(
          'INSERT INTO plot_worker (worker_id, plot_id) VALUES (?, ?)',
          [data.id, plotId]
        );
      }

      return { ok: true };
    } catch (error) {
      console.error("Database UpdateWorker Error:", error);
      return { ok: false, error: "Failed to update worker." };
    }
  });
