import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

async function getActualWeather() {
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=2.31&longitude=102.43&current_weather=true");
    const data = await response.json();
    const temp = Math.round(data.current_weather.temperature);
    const code = data.current_weather.weathercode;
    
    // Mapping Open-Meteo codes to readable status
    let status = "Sunny";
    if (code === 0) status = "Clear Sky";
    else if (code <= 3) status = "Partly Cloudy";
    else if (code <= 48) status = "Foggy";
    else if (code <= 57) status = "Drizzle";
    else if (code <= 67) status = "Rainy";
    else if (code <= 77) status = "Snowy";
    else if (code <= 82) status = "Rain Showers";
    else if (code <= 86) status = "Snow Showers";
    else if (code >= 95) status = "Thunderstorm";

    return `${status}, ${temp}°C`;
  } catch (error) {
    return "Sunny, 32°C"; // Fallback
  }
}

export const getDashboardStats = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const weather = await getActualWeather();
      
      // 1. Total Harvest today
      const [harvestRows]: any = await db.execute(`
        SELECT SUM(weight_kg) as total_weight 
        FROM harvest_logs 
        WHERE DATE(logged_at) = CURDATE()
      `);
      
      // 2. Pending Inventory Requests (status = 'Pending')
      const [inventoryRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_requests 
        FROM inventory_requests 
        WHERE status = 'Pending'
      `);

      // 3. Pending User Approvals
      const [approvalRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_users 
        FROM users 
        WHERE status = 'pending'
      `);

      // 4. Active Tasks (not completed)
      const [taskRows]: any = await db.execute(`
        SELECT COUNT(*) as active_tasks 
        FROM tasks 
        WHERE status != 'Completed'
      `);

      // 5. Total Plots
      const [plotRows]: any = await db.execute(`
        SELECT COUNT(*) as total_plots FROM plots
      `);

      // 8. Total Workers
      const [workerRows]: any = await db.execute(`
        SELECT COUNT(*) as total_workers FROM users WHERE role = 'worker' AND status = 'active'
      `);

      // 9. Productivity Trend (This Month vs Last Month)
      const [thisMonthRows]: any = await db.execute(`
        SELECT SUM(weight_kg) as total 
        FROM harvest_logs 
        WHERE YEAR(logged_at) = YEAR(CURDATE()) AND MONTH(logged_at) = MONTH(CURDATE())
      `);
      const [lastMonthRows]: any = await db.execute(`
        SELECT SUM(weight_kg) as total 
        FROM harvest_logs 
        WHERE YEAR(logged_at) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) 
        AND MONTH(logged_at) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
      `);

      const thisMonth = Number(thisMonthRows[0].total || 0);
      const lastMonth = Number(lastMonthRows[0].total || 0);
      let trend = 0;
      if (lastMonth > 0) {
        trend = Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
      } else if (thisMonth > 0) {
        trend = 100; // If there was no harvest last month but there is this month
      }

      // 6. Recent Harvest Logs (Last 5)
      const [recentHarvests]: any = await db.execute(`
        SELECT h.*, p.name as plot_name, u.full_name as worker_name
        FROM harvest_logs h
        JOIN plots p ON h.plot_id = p.id
        LEFT JOIN users u ON h.worker_id = u.id
        ORDER BY h.logged_at DESC
        LIMIT 5
      `);

      // 7. Recent Incidents (Last 5)
      const [recentIncidents]: any = await db.execute(`
        SELECT i.*, p.name as plot_name
        FROM incidents i
        JOIN plots p ON i.plot_id = p.id
        ORDER BY i.reported_at DESC
        LIMIT 5
      `);

      return {
        ok: true,
        stats: {
          todayHarvest: harvestRows[0].total_weight || 0,
          pendingInventoryRequests: inventoryRows[0].pending_requests || 0,
          pendingApprovals: approvalRows[0].pending_users || 0,
          activeTasks: taskRows[0].active_tasks || 0,
          totalPlots: plotRows[0].total_plots || 0,
          totalWorkers: workerRows[0].total_workers || 0,
          productivityTrend: trend,
          weather,
        },
        recentHarvests,
        recentIncidents,
      };
    } catch (error) {
      console.error("Database GetDashboardStats Error:", error);
      return { ok: false, error: "Failed to fetch dashboard stats." };
    }
  });

export const getSupervisorDashboardStats = createServerFn({ method: "POST" })
  .inputValidator(z.object({ 
    plotId: z.number(),
    userId: z.number().optional() 
  }))
  .handler(async ({ data: { plotId, userId } }) => {
    try {
      const db = await getDb();
      const weather = await getActualWeather();
      console.log(`Fetching stats for plot ${plotId}, user ${userId}`);
      
      // 1. Security Check
      if (userId) {
        const [accessRows]: any = await db.execute(
          'SELECT 1 FROM user_plot WHERE user_id = ? AND plot_id = ?',
          [userId, plotId]
        );
        if (accessRows.length === 0) {
          return { ok: false, error: "Access Denied: Plot not assigned to you." };
        }
      }

      // 2. Aggregations
      const [harvestRows]: any = await db.execute(`
        SELECT COALESCE(SUM(weight_kg), 0) as total_weight 
        FROM harvest_logs 
        WHERE DATE(logged_at) = CURDATE() AND plot_id = ?
      `, [plotId]);
      
      const [taskRows]: any = await db.execute(`
        SELECT COUNT(*) as active_tasks FROM tasks 
        WHERE status != 'Completed' AND plot_id = ?
      `, [plotId]);

      const [workerRows]: any = await db.execute(`
        SELECT u.id, u.full_name, u.profile_picture
        FROM users u
        JOIN user_plot up ON u.id = up.user_id
        WHERE up.plot_id = ? AND u.role = 'worker' AND u.status = 'active'
      `, [plotId]);

      const [allPlotTasks]: any = await db.execute(`
        SELECT COUNT(*) as total, SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed
        FROM tasks WHERE plot_id = ?
      `, [plotId]);

      // 3. Recent Items (with date string conversion)
      const [rawHarvests]: any = await db.execute(`
        SELECT h.*, p.name as plot_name, u.full_name as worker_name
        FROM harvest_logs h
        JOIN plots p ON h.plot_id = p.id
        LEFT JOIN users u ON h.worker_id = u.id
        WHERE h.plot_id = ?
        ORDER BY h.logged_at DESC LIMIT 5
      `, [plotId]);

      const [rawIncidents]: any = await db.execute(`
        SELECT i.*, p.name as plot_name
        FROM incidents i
        JOIN plots p ON i.plot_id = p.id
        WHERE i.plot_id = ?
        ORDER BY i.reported_at DESC LIMIT 5
      `, [plotId]);

      const totalTasks = allPlotTasks[0].total || 0;
      const completedTasks = Number(allPlotTasks[0].completed || 0);
      const taskProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        ok: true,
        stats: {
          todayHarvest: Number(harvestRows[0].total_weight),
          activeTasks: Number(taskRows[0].active_tasks),
          totalWorkers: workerRows.length,
          taskProgress,
          weather, 
        },
        workers: workerRows || [],
        recentHarvests: rawHarvests.map((h: any) => ({
          ...h,
          logged_at: h.logged_at ? new Date(h.logged_at).toISOString() : null,
          bunches: h.bunch_count
        })),
        recentIncidents: rawIncidents.map((i: any) => ({
          ...i,
          reported_at: i.reported_at ? new Date(i.reported_at).toISOString() : null
        })),
      };
    } catch (error: any) {
      console.error("Database GetSupervisorDashboardStats Error:", error);
      return { ok: false, error: error.message || "Failed to aggregate supervisor stats." };
    }
  });

export const getWorkerDashboardStats = createServerFn({ method: "POST" })
  .inputValidator(z.object({ userId: z.number() }))
  .handler(async ({ data: { userId } }) => {
    try {
      const db = await getDb();
      const weather = await getActualWeather();
      
      // 1. Worker's Harvest today
      const [harvestRows]: any = await db.execute(`
        SELECT COALESCE(SUM(weight_kg), 0) as total_weight, COALESCE(SUM(bunch_count), 0) as total_bunches
        FROM harvest_logs 
        WHERE DATE(logged_at) = CURDATE() AND worker_id = ?
      `, [userId]);
      
      // 2. Worker's Pending Tasks
      const [pendingTaskRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_tasks 
        FROM task_worker tw
        JOIN tasks t ON tw.task_id = t.id
        WHERE tw.user_id = ? AND tw.status IN ('Assigned', 'Submitted') AND t.status != 'Completed'
      `, [userId]);

      // 3. Worker's Completed Tasks Today
      const [completedTaskRows]: any = await db.execute(`
        SELECT COUNT(*) as completed_tasks 
        FROM task_worker tw
        JOIN tasks t ON tw.task_id = t.id
        WHERE tw.user_id = ? AND t.status = 'Completed' AND DATE(t.completed_at) = CURDATE()
      `, [userId]);

      // 4. Worker's Recent Harvest Logs (Last 5)
      const [rawHarvests]: any = await db.execute(`
        SELECT h.*, p.name as plot_name
        FROM harvest_logs h
        JOIN plots p ON h.plot_id = p.id
        WHERE h.worker_id = ?
        ORDER BY h.logged_at DESC
        LIMIT 5
      `, [userId]);

      return {
        ok: true,
        stats: {
          todayHarvestWeight: Number(harvestRows[0].total_weight),
          todayHarvestBunches: Number(harvestRows[0].total_bunches),
          pendingTasks: Number(pendingTaskRows[0].pending_tasks),
          completedTasksToday: Number(completedTaskRows[0].completed_tasks),
          weather, 
        },
        recentHarvests: rawHarvests.map((h: any) => ({
          ...h,
          logged_at: h.logged_at ? new Date(h.logged_at).toISOString() : null,
          bunches: h.bunch_count
        })),
      };
    } catch (error: any) {
      console.error("Database GetWorkerDashboardStats Error:", error);
      return { ok: false, error: error.message || "Failed to aggregate worker stats." };
    }
  });
