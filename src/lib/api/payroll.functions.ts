import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Get stored market rate from settings
export const getMarketPrice = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute("SELECT value FROM system_settings WHERE key_name = 'rate_per_kg'");
      return { ok: true, rate: Number(rows[0]?.value || 0.42) };
    } catch (error) {
      console.error("Database GetMarketPrice Error:", error);
      return { ok: false, error: "Failed to fetch market rate." };
    }
  });

// Fetch latest CPO price from MPOB and update settings
export const syncMarketPrice = createServerFn({ method: "POST" })
  .handler(async () => {
    try {
      const url = 'https://bepi.mpob.gov.my/admin2/price_local_daily_view_cpo_msia.php?more=Y&jenis=3M';
      const response = await fetch(url);
      const html = await response.text();
      
      // Heuristic parsing: Find all numbers in format X,XXX.XX
      // We want the last non-empty price cell in the table.
      // Usually these prices are between 3,000 and 6,000 RM/Tonne.
      const priceRegex = /(\d{1},\d{3}\.\d{2})/g;
      const matches = html.match(priceRegex);
      
      if (!matches || matches.length === 0) {
        return { ok: false, error: "Could not find price data on MPOB website." };
      }

      // Get the last match which usually represents the most recent daily entry
      const latestRaw = matches[matches.length - 1].replace(',', '');
      const latestPriceTonne = parseFloat(latestRaw);
      
      if (isNaN(latestPriceTonne)) {
        return { ok: false, error: "Parsed price is not a valid number." };
      }

      // Convert RM/Tonne to RM/KG (divide by 1000)
      const ratePerKg = (latestPriceTonne / 1000).toFixed(4);

      const db = await getDb();
      await db.execute(
        "UPDATE system_settings SET value = ? WHERE key_name = 'rate_per_kg'",
        [ratePerKg]
      );

      return { ok: true, rate: Number(ratePerKg), rawTonne: latestPriceTonne };
    } catch (error) {
      console.error("MPOB Sync Error:", error);
      return { ok: false, error: "Network error while syncing with MPOB." };
    }
  });

// Mark a receipt as processed/downloaded
export const markReceiptDownloaded = createServerFn({ method: "POST" })
  .inputValidator(z.object({ log_id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('UPDATE harvest_logs SET is_downloaded = TRUE WHERE id = ?', [data.log_id]);
      return { ok: true };
    } catch (error) {
      console.error("Database MarkReceiptDownloaded Error:", error);
      return { ok: false, error: "Failed to mark receipt as downloaded." };
    }
  });

// Calculate payroll based on each individual collection result
export const getPayrollData = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ratePerKg: z.number().positive() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      // Query individual harvest logs and their associated task/plot details
      const [rows]: any = await db.execute(`
        SELECT 
          h.id as log_id,
          COALESCE(t.title, 'General Harvest') as task_name,
          p.code as plot_code,
          h.weight_kg,
          h.bunch_count,
          h.logged_at,
          h.is_downloaded,
          COALESCE(t.assigned_to, h.supervisor) as supervisor
        FROM harvest_logs h
        LEFT JOIN tasks t ON h.task_id = t.id
        JOIN plots p ON h.plot_id = p.id
        ORDER BY h.logged_at DESC
      `);

      const payroll = rows.map((row: any) => ({
        ...row,
        weight_kg: Number(row.weight_kg),
        gross_pay: Number(row.weight_kg) * data.ratePerKg,
        is_downloaded: !!row.is_downloaded
      }));

      return { ok: true, payroll };
    } catch (error) {
      console.error("Database GetPayroll Error:", error);
      return { ok: false, error: "Failed to calculate collection payroll." };
    }
  });
