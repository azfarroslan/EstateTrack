import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Fetch all plots
export const getPlots = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT * FROM plots');
      return { ok: true, plots: rows };
    } catch (error) {
      console.error("Database GetPlots Error:", error);
      return { ok: false, error: "Failed to fetch plots." };
    }
  });

// Add a new plot
export const addPlot = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      code: z.string().min(1),
      name: z.string().min(1),
      hectares: z.number().positive(),
      latitude: z.number().nullable().optional(),
      longitude: z.number().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const lat = data.latitude ?? null;
      const lng = data.longitude ?? null;
      const [result]: any = await db.execute(
        'INSERT INTO plots (code, name, hectares, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
        [data.code, data.name, data.hectares, lat, lng]
      );
      return { ok: true, plotId: result.insertId };
    } catch (error) {
      console.error("Database AddPlot Error:", error);
      return { ok: false, error: "Failed to add plot." };
    }
  });

// Update an existing plot
export const updatePlot = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      code: z.string().min(1),
      name: z.string().min(1),
      hectares: z.number().positive(),
      latitude: z.number().nullable().optional(),
      longitude: z.number().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const lat = data.latitude ?? null;
      const lng = data.longitude ?? null;
      await db.execute(
        'UPDATE plots SET code = ?, name = ?, hectares = ?, latitude = ?, longitude = ? WHERE id = ?',
        [data.code, data.name, data.hectares, lat, lng, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database UpdatePlot Error:", error);
      return { ok: false, error: "Failed to update plot." };
    }
  });

// Delete a plot
export const deletePlot = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM plots WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DeletePlot Error:", error);
      return { ok: false, error: "Failed to delete plot." };
    }
  });
