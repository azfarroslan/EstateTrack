# EstateTrack Codebase Export

This document contains a comprehensive review of the EstateTrack project structure, configuration rules, database migrations, and backend server functions (controllers).

---

## 1. Project Directory Structure

```text
C:\Users\muham\OneDrive\Desktop\EstateTrack
├── .env
├── .gitignore
├── .prettierignore
├── .prettierrc
├── ANTIGRAVITY.md
├── add-proof-image-column.cjs
├── check-db-state.cjs
├── create-inv-req.cjs
├── eslint.config.js
├── link-harvest-to-tasks.cjs
├── package.json
├── package-lock.json
├── simplify-inventory.cjs
├── tsconfig.json
├── update-inv-partial-returns.cjs
├── update-inv-returns.cjs
├── update-task-types.cjs
├── update-task-worker.cjs
├── vite.config.ts
└── src
    ├── server.ts
    ├── start.ts
    ├── styles.css
    ├── routeTree.gen.ts
    ├── router.tsx
    ├── components
    │   ├── estate
    │   │   ├── Shell.tsx
    │   │   ├── auth
    │   │   └── modules
    │   │       ├── ApprovalsModule.tsx
    │   │       ├── DashboardModule.tsx
    │   │       ├── HarvestModule.tsx
    │   │       ├── InventoryModule.tsx
    │   │       ├── PayrollModule.tsx
    │   │       ├── PlotsModule.tsx
    │   │       ├── ProfileModule.tsx
    │   │       ├── ReportHubModule.tsx
    │   │       ├── SupervisorDashboardModule.tsx
    │   │       ├── SupervisorProfileModule.tsx
    │   │       ├── TasksModule.tsx
    │   │       ├── WorkerDashboardModule.tsx
    │   │       ├── WorkerProfileModule.tsx
    │   │       └── WorkersModule.tsx
    │   └── ui
    ├── hooks
    ├── lib
    │   ├── api
    │   │   ├── auth.functions.ts
    │   │   ├── dashboard.functions.ts
    │   │   ├── db.server.ts
    │   │   ├── example.functions.ts
    │   │   ├── harvest.functions.ts
    │   │   ├── inventory.functions.ts
    │   │   ├── payroll.functions.ts
    │   │   ├── plots.functions.ts
    │   │   ├── tasks.functions.ts
    │   │   ├── users.functions.ts
    │   │   └── workers.functions.ts
    │   ├── auth-store.ts
    │   ├── config.server.ts
    │   ├── error-capture.ts
    │   ├── error-page.ts
    │   ├── estate-store.ts
    │   ├── lovable-error-reporting.ts
    │   └── utils.ts
    └── routes
```

---

## 2. Configuration Files

### vite.config.ts
```typescript
// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
```

### tsconfig.json
```json
{
  "include": ["src/**/*.ts", "src/**/*.tsx", "vite.config.ts", "eslint.config.js"],
  "compilerOptions": {
    "target": "ES2022",
    "jsx": "react-jsx",
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client"],

    /* Bundler mode */
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": false,
    "noEmit": true,

    /* Linting */
    "skipLibCheck": true,
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### package.json
```json
{
  "name": "tanstack_start_ts",
  "private": true,
  "sideEffects": false,
  "type": "module",
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "build:dev": "vite build --mode development",
    "preview": "vite preview",
    "lint": "eslint .",
    "format": "prettier --write ."
  },
  "dependencies": {
    "@hookform/resolvers": "^5.2.2",
    "@radix-ui/react-accordion": "^1.2.12",
    "@radix-ui/react-alert-dialog": "^1.1.15",
    "@radix-ui/react-aspect-ratio": "^1.1.8",
    "@radix-ui/react-avatar": "^1.1.11",
    "@radix-ui/react-checkbox": "^1.3.3",
    "@radix-ui/react-collapsible": "^1.1.12",
    "@radix-ui/react-context-menu": "^2.2.16",
    "@radix-ui/react-dialog": "^1.1.15",
    "@radix-ui/react-dropdown-menu": "^2.1.16",
    "@radix-ui/react-hover-card": "^1.1.15",
    "@radix-ui/react-label": "^2.1.8",
    "@radix-ui/react-menubar": "^1.1.16",
    "@radix-ui/react-navigation-menu": "^1.2.14",
    "@radix-ui/react-popover": "^1.1.15",
    "@radix-ui/react-progress": "^1.1.8",
    "@radix-ui/react-radio-group": "^1.3.8",
    "@radix-ui/react-scroll-area": "^1.2.10",
    "@radix-ui/react-select": "^2.2.6",
    "@radix-ui/react-separator": "^1.1.8",
    "@radix-ui/react-slider": "^1.3.6",
    "@radix-ui/react-slot": "^1.2.4",
    "@radix-ui/react-switch": "^1.2.6",
    "@radix-ui/react-tabs": "^1.1.13",
    "@radix-ui/react-toggle": "^1.1.10",
    "@radix-ui/react-toggle-group": "^1.1.11",
    "@radix-ui/react-tooltip": "^1.2.8",
    "@tailwindcss/vite": "^4.2.1",
    "@tanstack/react-query": "^5.83.0",
    "@tanstack/react-router": "^1.168.25",
    "@tanstack/react-start": "^1.167.50",
    "@tanstack/router-plugin": "^1.167.28",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "cmdk": "^1.1.1",
    "date-fns": "^4.1.0",
    "embla-carousel-react": "^8.6.0",
    "html2canvas": "^1.4.1",
    "input-otp": "^1.4.2",
    "jspdf": "^4.2.1",
    "jspdf-autotable": "^5.0.8",
    "leaflet": "^1.9.4",
    "lucide-react": "^0.575.0",
    "mysql2": "^3.22.5",
    "react": "^19.2.0",
    "react-day-picker": "^9.14.0",
    "react-dom": "^19.2.0",
    "react-hook-form": "^7.71.2",
    "react-leaflet": "^5.0.0",
    "react-resizable-panels": "^4.6.5",
    "recharts": "^2.15.0",
    "sonner": "^2.0.7",
    "tailwind-merge": "^3.5.0",
    "tailwindcss": "^4.2.1",
    "tw-animate-css": "^1.3.4",
    "vaul": "^1.1.2",
    "vite-tsconfig-paths": "^6.0.2",
    "zod": "^3.24.2",
    "zustand": "^5.0.14"
  },
  "devDependencies": {
    "@eslint/js": "^9.32.0",
    "@lovable.dev/vite-tanstack-config": "^2.1.1",
    "@types/node": "^22.16.5",
    "@types/react": "^19.2.0",
    "@types/react-dom": "^19.2.0",
    "@vitejs/plugin-react": "^5.0.4",
    "eslint": "^9.32.0",
    "eslint-config-prettier": "^10.1.1",
    "eslint-plugin-prettier": "^5.2.6",
    "eslint-plugin-react-hooks": "^5.2.0",
    "eslint-plugin-react-refresh": "^0.4.20",
    "globals": "^15.15.0",
    "nitro": "3.0.260429-beta",
    "prettier": "^3.7.3",
    "typescript": "^5.8.3",
    "typescript-eslint": "^8.56.1",
    "vite": "^7.3.1"
  }
}
```

---

## 3. Database Migration Scripts

### add-proof-image-column.cjs
```javascript
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function run() {
  try {
    const db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'estatetrack'
    });

    console.log("Connected to database:", process.env.DB_DATABASE);

    // 1. Add proof_image to task_worker
    console.log("Altering task_worker table...");
    try {
      await db.query("ALTER TABLE task_worker ADD COLUMN proof_image LONGTEXT NULL");
      console.log("Column 'proof_image' added to task_worker.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'proof_image' already exists in task_worker.");
      } else {
        throw e;
      }
    }

    // 2. Add proof_image to tasks
    console.log("Altering tasks table...");
    try {
      await db.query("ALTER TABLE tasks ADD COLUMN proof_image LONGTEXT NULL");
      console.log("Column 'proof_image' added to tasks.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'proof_image' already exists in tasks.");
      } else {
        throw e;
      }
    }

    await db.end();
    console.log("Migration completed successfully.");
  } catch (err) {
    console.error("Migration failed:", err);
  }
}

run();
```

### update-task-worker.cjs
```javascript
const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Updating task_worker table schema...");
    try {
      await db.query("ALTER TABLE task_worker ADD COLUMN status ENUM('Assigned', 'Submitted') DEFAULT 'Assigned'");
      console.log("Column added successfully.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'status' already exists in task_worker.");
      } else {
        throw e;
      }
    }
    
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
```

---

## 4. Backend Controllers / API Functions

### db.server.ts
```typescript
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Database connection configuration
export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'estatetrack',
};

// Singleton pattern for the database pool
const globalPool = globalThis as unknown as { pool: mysql.Pool | undefined };

export async function getDb() {
  if (!globalPool.pool) {
    console.log("Initializing database connection pool singleton...");
    globalPool.pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    });
  }
  return globalPool.pool;
}
```

### auth.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Define the Login Server Function
export const loginUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
      password: z.string(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      // Query the user by email
      const [rows]: any = await db.execute(
        'SELECT id, full_name, email, role, status, profile_picture, created_at, password FROM users WHERE email = ? AND password = ?',
        [data.email, data.password]
      );

      if (rows.length === 0) {
        return { ok: false, error: "Invalid email or password." };
      }

      const user = rows[0];

      if (user.status === "pending") {
        return { ok: false, error: "Account pending approval.", status: "pending", userId: user.id };
      }

      if (user.status === "denied") {
        return { ok: false, error: "Your registration was denied. Contact management.", status: "denied" };
      }

      // Fetch assigned plots
      const [plotRows]: any = await db.execute(
        'SELECT plot_id FROM user_plot WHERE user_id = ?',
        [user.id]
      );
      user.assigned_plot_ids = plotRows.map((p: any) => p.plot_id);

      // Return user data (excluding password for safety)
      const { password, ...safeUser } = user;
      return { ok: true, user: safeUser };
    } catch (error: any) {
      console.error("Database Login Error:", error);
      return { ok: false, error: "Database connection failed. Is XAMPP MySQL running?" };
    }
  });

// Define the Registration Server Function
export const registerUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      full_name: z.string().min(1),
      email: z.string().email(),
      password: z.string().min(6),
      requested_plot_id: z.number(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();

      // Check if email already exists
      const [existing]: any = await db.execute(
        'SELECT id FROM users WHERE email = ?',
        [data.email]
      );

      if (existing.length > 0) {
        return { ok: false, error: "An account with this email already exists." };
      }

      // Insert new user
      const [result]: any = await db.execute(
        'INSERT INTO users (full_name, email, password, status) VALUES (?, ?, ?, ?)',
        [data.full_name, data.email, data.password, 'pending']
      );

      return { ok: true, userId: result.insertId };
    } catch (error) {
      console.error("Database Registration Error:", error);
      return { ok: false, error: "Registration failed. Check database connection." };
    }
  });
```

### dashboard.functions.ts
```typescript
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
      
      const [harvestRows]: any = await db.execute(`
        SELECT SUM(weight_kg) as total_weight 
        FROM harvest_logs 
        WHERE DATE(logged_at) = CURDATE()
      `);
      
      const [inventoryRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_requests 
        FROM inventory_requests 
        WHERE status = 'Pending'
      `);

      const [approvalRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_users 
        FROM users 
        WHERE status = 'pending'
      `);

      const [taskRows]: any = await db.execute(`
        SELECT COUNT(*) as active_tasks 
        FROM tasks 
        WHERE status != 'Completed'
      `);

      const [plotRows]: any = await db.execute(`
        SELECT COUNT(*) as total_plots FROM plots
      `);

      const [workerRows]: any = await db.execute(`
        SELECT COUNT(*) as total_workers FROM users WHERE role = 'worker' AND status = 'active'
      `);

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
        trend = 100;
      }

      const [recentHarvests]: any = await db.execute(`
        SELECT h.*, p.name as plot_name, u.full_name as worker_name
        FROM harvest_logs h
        JOIN plots p ON h.plot_id = p.id
        LEFT JOIN users u ON h.worker_id = u.id
        ORDER BY h.logged_at DESC
        LIMIT 5
      `);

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
      
      if (userId) {
        const [accessRows]: any = await db.execute(
          'SELECT 1 FROM user_plot WHERE user_id = ? AND plot_id = ?',
          [userId, plotId]
        );
        if (accessRows.length === 0) {
          return { ok: false, error: "Access Denied: Plot not assigned to you." };
        }
      }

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
      
      const [harvestRows]: any = await db.execute(`
        SELECT COALESCE(SUM(weight_kg), 0) as total_weight, COALESCE(SUM(bunch_count), 0) as total_bunches
        FROM harvest_logs 
        WHERE DATE(logged_at) = CURDATE() AND worker_id = ?
      `, [userId]);
      
      const [pendingTaskRows]: any = await db.execute(`
        SELECT COUNT(*) as pending_tasks 
        FROM task_worker tw
        JOIN tasks t ON tw.task_id = t.id
        WHERE tw.user_id = ? AND tw.status IN ('Assigned', 'Submitted') AND t.status != 'Completed'
      `, [userId]);

      const [completedTaskRows]: any = await db.execute(`
        SELECT COUNT(*) as completed_tasks 
        FROM task_worker tw
        JOIN tasks t ON tw.task_id = t.id
        WHERE tw.user_id = ? AND t.status = 'Completed' AND DATE(t.completed_at) = CURDATE()
      `, [userId]);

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
```

### example.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getServerConfig } from "../config.server";

export const getGreeting = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().min(1) }))
  .handler(async ({ data }) => {
    const config = getServerConfig();
    return {
      greeting: `Hello, ${data.name}!`,
      mode: config.nodeEnv ?? "unknown",
    };
  });
```

### harvest.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

export const getHarvestLogs = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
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

export const addHarvestLog = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      worker_id: z.number().nullable().optional(),
      plot_id: z.number(),
      task_id: z.number().nullable().optional(),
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
```

### inventory.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

export const getInventory = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT * FROM inventory');
      return { ok: true, inventory: rows };
    } catch (error) {
      console.error("Database GetInventory Error:", error);
      return { ok: false, error: "Failed to fetch inventory." };
    }
  });

export const addInventoryItem = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(1),
      category: z.enum(['Fertilizer', 'Pesticide', 'Hardware Tool']),
      quantity: z.number().int().nonnegative(),
      min_threshold: z.number().int().nonnegative(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const [result]: any = await db.execute(
        'INSERT INTO inventory (name, category, quantity, min_threshold) VALUES (?, ?, ?, ?)',
        [data.name, data.category, data.quantity, data.min_threshold]
      );
      return { ok: true, id: result.insertId };
    } catch (error) {
      console.error("Database AddInventory Error:", error);
      return { ok: false, error: "Failed to add inventory item." };
    }
  });

export const updateInventoryItem = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      name: z.string().min(1),
      category: z.enum(['Fertilizer', 'Pesticide', 'Hardware Tool']),
      quantity: z.number().int().nonnegative(),
      min_threshold: z.number().int().nonnegative(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE inventory SET name = ?, category = ?, quantity = ?, min_threshold = ? WHERE id = ?',
        [data.name, data.category, data.quantity, data.min_threshold, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database UpdateInventoryItem Error:", error);
      return { ok: false, error: "Failed to update inventory item." };
    }
  });

export const deleteInventoryItem = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM inventory WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DeleteInventory Error:", error);
      return { ok: false, error: "Failed to delete inventory item." };
    }
  });

export const updateInventoryQuantity = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      quantity: z.number().int(), 
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE inventory SET quantity = quantity + ? WHERE id = ?',
        [data.quantity, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database UpdateInventory Error:", error);
      return { ok: false, error: "Failed to update inventory." };
    }
  });

export const requestInventory = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      inventory_id: z.number(),
      task_id: z.number(),
      requested_by_id: z.number(),
      quantity: z.number().int().positive(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'INSERT INTO inventory_requests (inventory_id, task_id, requested_by_id, quantity, status) VALUES (?, ?, ?, ?, ?)',
        [data.inventory_id, data.task_id, data.requested_by_id, data.quantity, 'Pending']
      );
      return { ok: true };
    } catch (error) {
      console.error("Database RequestInventory Error:", error);
      return { ok: false, error: "Failed to submit request." };
    }
  });

export const initiateReturn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      request_id: z.number(),
      quantity: z.number().int().positive(),
      comment: z.string().min(1),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE inventory_requests SET status = ?, return_quantity = ?, return_comment = ? WHERE id = ?',
        ['Returning', data.quantity, data.comment, data.request_id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database InitiateReturn Error:", error);
      return { ok: false, error: "Failed to initiate return." };
    }
  });

export const getInventoryRequests = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute(`
        SELECT ir.*, i.name as item_name, t.title as task_title, u.full_name as requester_name
        FROM inventory_requests ir
        JOIN inventory i ON ir.inventory_id = i.id
        LEFT JOIN tasks t ON ir.task_id = t.id
        JOIN users u ON ir.requested_by_id = u.id
        ORDER BY ir.requested_at DESC
      `);
      return { ok: true, requests: rows };
    } catch (error) {
      console.error("Database GetInventoryRequests Error:", error);
      return { ok: false, error: "Failed to fetch requests." };
    }
  });

export const respondToRequest = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      status: z.enum(['Approved', 'Denied', 'Returned']),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const [reqRows]: any = await db.execute('SELECT inventory_id, quantity, return_quantity, status FROM inventory_requests WHERE id = ?', [data.id]);
      if (reqRows.length === 0) return { ok: false, error: "Request not found" };
      const req = reqRows[0];

      if (data.status === 'Approved') {
        const [invRows]: any = await db.execute('SELECT quantity FROM inventory WHERE id = ?', [req.inventory_id]);
        if (invRows[0].quantity < req.quantity) {
          return { ok: false, error: "Insufficient stock to approve this request." };
        }
        await db.execute('UPDATE inventory SET quantity = quantity - ? WHERE id = ?', [req.quantity, req.inventory_id]);
      } else if (data.status === 'Returned') {
        await db.execute('UPDATE inventory SET quantity = quantity + ? WHERE id = ?', [req.return_quantity, req.inventory_id]);
      }
      
      await db.execute(
        'UPDATE inventory_requests SET status = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?',
        [data.status, data.id]
      );
      
      return { ok: true };
    } catch (error) {
      console.error("Database RespondToRequest Error:", error);
      return { ok: false, error: "Failed to update request." };
    }
  });
```

### payroll.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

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

export const syncMarketPrice = createServerFn({ method: "POST" })
  .handler(async () => {
    try {
      const url = 'https://bepi.mpob.gov.my/admin2/price_local_daily_view_cpo_msia.php?more=Y&jenis=3M';
      const response = await fetch(url);
      const html = await response.text();
      const priceRegex = /(\d{1},\d{3}\.\d{2})/g;
      const matches = html.match(priceRegex);
      
      if (!matches || matches.length === 0) {
        return { ok: false, error: "Could not find price data on MPOB website." };
      }

      const latestRaw = matches[matches.length - 1].replace(',', '');
      const latestPriceTonne = parseFloat(latestRaw);
      
      if (isNaN(latestPriceTonne)) {
        return { ok: false, error: "Parsed price is not a valid number." };
      }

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

export const getPayrollData = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ratePerKg: z.number().positive() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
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
```

### plots.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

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
```

### tasks.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// --- TASKS ---

export const getTasks = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute(`
        SELECT t.*, p.code as plot_code, p.name as plot_name 
        FROM tasks t
        JOIN plots p ON t.plot_id = p.id
        ORDER BY t.due_date ASC
      `);
      
      const [workerAssignments]: any = await db.execute(`
        SELECT tw.task_id, u.id, u.full_name, tw.status, tw.proof_image 
        FROM task_worker tw 
        JOIN users u ON tw.user_id = u.id
      `);
      
      const tasksWithWorkers = rows.map((task: any) => {
        const assignedWorkers = workerAssignments.filter((wa: any) => wa.task_id === task.id);
        return {
          ...task,
          worker_ids: assignedWorkers.map((w: any) => w.id),
          worker_names: assignedWorkers.map((w: any) => w.full_name),
          workers: assignedWorkers
        };
      });

      return { ok: true, tasks: tasksWithWorkers };
    } catch (error) {
      console.error("Database GetTasks Error:", error);
      return { ok: false, error: "Failed to fetch tasks." };
    }
  });

export const getWorkerTasks = createServerFn({ method: "POST" })
  .inputValidator(z.object({ userId: z.number() }))
  .handler(async ({ data }) => {
    try {
      console.log(`[getWorkerTasks] Fetching tasks for userId: ${data.userId}`);
      const db = await getDb();
      const [rows]: any = await db.execute(`
        SELECT t.*, p.code as plot_code, p.name as plot_name, tw.status as worker_task_status, tw.proof_image as worker_proof_image
        FROM tasks t
        JOIN plots p ON t.plot_id = p.id
        JOIN task_worker tw ON t.id = tw.task_id
        WHERE tw.user_id = ?
        ORDER BY t.due_date ASC
      `, [data.userId]);
      console.log(`[getWorkerTasks] Found ${rows.length} tasks for userId: ${data.userId}`);
      return { ok: true, tasks: rows };
    } catch (error) {
      console.error("Database GetWorkerTasks Error:", error);
      return { ok: false, error: "Failed to fetch worker tasks." };
    }
  });

export const addTask = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      title: z.string().min(1),
      type: z.enum(['Weeding', 'Fertilizing', 'Pruning', 'Spraying', 'Harvesting']),
      plot_id: z.number(),
      assigned_to: z.string().min(1), // Supervisor name
      due_date: z.string(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const [result]: any = await db.execute(
        'INSERT INTO tasks (title, type, plot_id, assigned_to, due_date, status) VALUES (?, ?, ?, ?, ?, ?)',
        [data.title, data.type, data.plot_id, data.assigned_to, data.due_date, 'Pending']
      );
      return { ok: true, id: result.insertId };
    } catch (error) {
      console.error("Database AddTask Error:", error);
      return { ok: false, error: "Failed to create task." };
    }
  });

export const delegateTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number(), user_ids: z.array(z.number()) }))
  .handler(async ({ data }) => {
    try {
      console.log(`[delegateTask] Delegating task ${data.id} to userIds:`, data.user_ids);
      const db = await getDb();
      await db.execute('UPDATE tasks SET status = ? WHERE id = ?', ['Delegated', data.id]);
      await db.execute('DELETE FROM task_worker WHERE task_id = ?', [data.id]);
      for (const uid of data.user_ids) {
        await db.execute('INSERT INTO task_worker (task_id, user_id, status) VALUES (?, ?, ?)', [data.id, uid, 'Assigned']);
      }
      return { ok: true };
    } catch (error) {
      console.error("Database DelegateTask Error:", error);
      return { ok: false, error: "Failed to delegate task." };
    }
  });

export const submitTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ taskId: z.number(), userId: z.number(), proofImage: z.string().optional() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE task_worker SET status = ?, proof_image = ? WHERE task_id = ? AND user_id = ?',
        ['Submitted', data.proofImage || null, data.taskId, data.userId]
      );
      
      const [pendingRows]: any = await db.execute(
        'SELECT COUNT(*) as count FROM task_worker WHERE task_id = ? AND status = ?',
        [data.taskId, 'Assigned']
      );
      
      if (pendingRows[0].count === 0) {
        await db.execute('UPDATE tasks SET status = ? WHERE id = ?', ['Submitted', data.taskId]);
      }
      
      return { ok: true };
    } catch (error) {
      console.error("Database SubmitTask Error:", error);
      return { ok: false, error: "Failed to submit task." };
    }
  });

export const confirmTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number(), proofImage: z.string().optional() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      let finalProofImage = data.proofImage || null;
      if (!finalProofImage) {
        const [workerRows]: any = await db.execute(
          'SELECT proof_image FROM task_worker WHERE task_id = ? AND proof_image IS NOT NULL LIMIT 1',
          [data.id]
        );
        if (workerRows.length > 0) {
          finalProofImage = workerRows[0].proof_image;
        }
      }

      await db.execute(
        'UPDATE tasks SET status = ?, completed_at = CURRENT_TIMESTAMP, proof_image = ? WHERE id = ?',
        ['Completed', finalProofImage, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database ConfirmTask Error:", error);
      return { ok: false, error: "Failed to confirm task." };
    }
  });

export const updateTask = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      title: z.string().min(1),
      type: z.enum(['Weeding', 'Fertilizing', 'Pruning', 'Spraying', 'Harvesting']),
      plot_id: z.number(),
      assigned_to: z.string().min(1),
      due_date: z.string(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE tasks SET title = ?, type = ?, plot_id = ?, assigned_to = ?, due_date = ? WHERE id = ?',
        [data.title, data.type, data.plot_id, data.assigned_to, data.due_date, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database UpdateTask Error:", error);
      return { ok: false, error: "Failed to update task." };
    }
  });

export const deleteTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM task_worker WHERE task_id = ?', [data.id]);
      await db.execute('DELETE FROM tasks WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DeleteTask Error:", error);
      return { ok: false, error: "Failed to delete task." };
    }
  });

// --- INCIDENTS ---

export const getIncidents = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute(`
        SELECT i.*, p.code as plot_code, p.name as plot_name 
        FROM incidents i
        JOIN plots p ON i.plot_id = p.id
        ORDER BY i.reported_at DESC
      `);
      return { ok: true, incidents: rows };
    } catch (error) {
      console.error("Database GetIncidents Error:", error);
      return { ok: false, error: "Failed to fetch incidents." };
    }
  });

export const acknowledgeIncident = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        "UPDATE incidents SET status = 'Acknowledged' WHERE id = ?",
        [data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database AcknowledgeIncident Error:", error);
      return { ok: false, error: "Failed to acknowledge incident." };
    }
  });

export const deleteIncident = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM incidents WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DeleteIncident Error:", error);
      return { ok: false, error: "Failed to delete incident." };
    }
  });

export const addIncident = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      plot_id: z.number(),
      type: z.enum(['Pest Outbreak', 'Weather Damage', 'Broken Tools', 'Other']),
      notes: z.string().min(1),
      reported_by: z.string().min(1),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const [result]: any = await db.execute(
        'INSERT INTO incidents (plot_id, type, notes, reported_by) VALUES (?, ?, ?, ?)',
        [data.plot_id, data.type, data.notes, data.reported_by]
      );
      return { ok: true, id: result.insertId };
    } catch (error) {
      console.error("Database AddIncident Error:", error);
      return { ok: false, error: "Failed to report incident." };
    }
  });
```

### users.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

export const getAllUsers = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT id, full_name, id_passport, nationality, email, role, status, profile_picture, created_at FROM users');
      
      const [plotAssignments]: any = await db.execute('SELECT user_id, plot_id FROM user_plot');
      
      const usersWithPlots = rows.map((user: any) => {
        return {
          ...user,
          assigned_plot_ids: plotAssignments
            .filter((pa: any) => pa.user_id === user.id)
            .map((pa: any) => pa.plot_id)
        };
      });

      return { ok: true, users: usersWithPlots };
    } catch (error) {
      console.error("Database GetAllUsers Error:", error);
      return { ok: false, error: "Failed to fetch users." };
    }
  });

export const updateUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      full_name: z.string().min(1),
      email: z.string().email(),
      id_passport: z.string().nullable().optional(),
      nationality: z.string().nullable().optional(),
      role: z.enum(["admin", "supervisor", "worker"]),
      assigned_plot_ids: z.array(z.number()),
      profile_picture: z.string().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      await db.execute(
        'UPDATE users SET full_name = ?, email = ?, id_passport = ?, nationality = ?, role = ?, profile_picture = ? WHERE id = ?',
        [data.full_name, data.email, data.id_passport || null, data.nationality || null, data.role, data.profile_picture || null, data.id]
      );
      
      await db.execute('DELETE FROM user_plot WHERE user_id = ?', [data.id]);
      for (const plotId of data.assigned_plot_ids) {
        await db.execute(
          'INSERT INTO user_plot (user_id, plot_id) VALUES (?, ?)',
          [data.id, plotId]
        );
      }

      return { ok: true };
    } catch (error) {
      console.error("Database UpdateUser Error:", error);
      return { ok: false, error: "Failed to update user." };
    }
  });

export const deleteUser = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM users WHERE id = ?', [data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DeleteUser Error:", error);
      return { ok: false, error: "Failed to delete user." };
    }
  });

export const approveUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      role: z.enum(["admin", "supervisor", "worker"]),
      plot_ids: z.array(z.number()),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      await db.execute(
        'UPDATE users SET role = ?, status = ? WHERE id = ?',
        [data.role, 'active', data.id]
      );
      
      await db.execute('DELETE FROM user_plot WHERE user_id = ?', [data.id]);
      for (const plotId of data.plot_ids) {
        await db.execute(
          'INSERT INTO user_plot (user_id, plot_id) VALUES (?, ?)',
          [data.id, plotId]
        );
      }

      return { ok: true };
    } catch (error) {
      console.error("Database ApproveUser Error:", error);
      return { ok: false, error: "Failed to approve user." };
    }
  });

export const denyUser = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute('UPDATE users SET status = ? WHERE id = ?', ['denied', data.id]);
      return { ok: true };
    } catch (error) {
      console.error("Database DenyUser Error:", error);
      return { ok: false, error: "Failed to deny user." };
    }
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number(),
      full_name: z.string().min(1),
      email: z.string().email(),
      profile_picture: z.string().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      await db.execute(
        'UPDATE users SET full_name = ?, email = ?, profile_picture = ? WHERE id = ?',
        [data.full_name, data.email, data.profile_picture || null, data.id]
      );
      return { ok: true };
    } catch (error) {
      console.error("Database UpdateMyProfile Error:", error);
      return { ok: false, error: "Failed to update profile." };
    }
  });

export const getMe = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute(
        'SELECT id, full_name, email, role, status, profile_picture, created_at FROM users WHERE id = ?',
        [data.id]
      );
      
      if (rows.length === 0) return { ok: false, error: "User not found." };
      
      const user = rows[0];
      const [plotRows]: any = await db.execute(
        'SELECT plot_id FROM user_plot WHERE user_id = ?',
        [user.id]
      );
      user.assigned_plot_ids = plotRows.map((p: any) => p.plot_id);

      return { ok: true, user };
    } catch (error) {
      console.error("Database GetMe Error:", error);
      return { ok: false, error: "Failed to fetch user data." };
    }
  });
```

### workers.functions.ts
```typescript
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

export const getWorkers = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT * FROM workers');
      
      const [plotAssignments]: any = await db.execute('SELECT worker_id, plot_id FROM plot_worker');
      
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
      
      const [result]: any = await db.execute(
        'INSERT INTO workers (full_name, id_passport, nationality) VALUES (?, ?, ?)',
        [data.full_name, data.id_passport, data.nationality]
      );
      
      const workerId = result.insertId;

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
      
      await db.execute(
        'UPDATE workers SET full_name = ?, id_passport = ?, nationality = ? WHERE id = ?',
        [data.full_name, data.id_passport, data.nationality, data.id]
      );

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
```
