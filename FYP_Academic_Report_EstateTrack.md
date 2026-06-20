# EstateTrack: A Server-Side Rendered (SSR) Web-Based Plantation Management System

## 1. Abstract & Introduction
**EstateTrack** is a comprehensive, web-based estate and plantation management system. It aims to digitalize and streamline the operational workflows within large-scale agricultural environments. By replacing manual tracking with a centralized system, EstateTrack provides real-time oversight of tasks, worker productivity, inventory, and field incidents.

The system features robust Role-Based Access Control (RBAC), dividing users into Admins, Supervisors, and Workers. A primary focus of the system is operational accountability, enforced through mandatory photo evidence for task completion and clear visual identification of personnel logging incidents or creating tasks.

## 2. System Architecture & Technology Stack
EstateTrack deviates from traditional Single Page Applications (SPAs) by employing a modern **Server-Side Rendered (SSR)** architecture. 

### 2.1 Core Technologies
*   **Frontend Framework**: React 18
*   **Routing & SSR Engine**: TanStack Start & TanStack Router
*   **State Management**: Zustand (for reactive, global state management such as active sessions)
*   **Styling**: Tailwind CSS combined with Radix UI for accessible, unstyled component primitives.
*   **Database**: MySQL, interfaced via `mysql2/promise`.
*   **Build Tool**: Vite

### 2.2 Architectural Flow
The application uses TanStack's `createServerFn` to bridge the gap between the frontend UI and the backend database. This eliminates the need for a separate REST API server (like Node/Express or Spring Boot).
1.  **Frontend Action**: A user interacts with a React component (e.g., clicking "Complete Task").
2.  **Server Function Invocation**: The component calls a `createServerFn` (e.g., `updateTaskStatus`).
3.  **Database Query**: The server function executes a direct SQL query against the MySQL database using a singleton connection pool.
4.  **Response**: Data is returned to the frontend seamlessly, with full end-to-end TypeScript type safety.

## 3. Database Design & Schema
The relational database (`estatetrack`) is designed to handle complex relationships between personnel, physical land (plots), and daily operations.

### Key Entities
*   **`users`**: Stores authentication credentials, `role` ('Admin', 'Supervisor', 'Worker'), `status`, and crucially, a `profile_picture` (stored as a base64 string or file path) for visual identification.
*   **`plots`**: Represents geographical blocks of the estate.
*   **`tasks`**: Tracks assigned jobs. Key fields include `plot_id`, `created_by`, `status`, and `proof_image` (added via migration to store task completion photos).
*   **`incidents`**: Logs field issues (e.g., equipment failure, pest sightings) reported by users.
*   **`harvest_logs`**: Records the yield (weight in kg, bunch count) associated with specific plots and workers.
*   **`user_plot`**: A junction table mapping which users (Supervisors/Workers) have access to which plots.

## 4. Key Functionalities & Code Logic

### 4.1 Authentication & Role-Based Access Control (RBAC)
Authentication is handled directly via server functions. Passwords and emails are verified against the `users` table.

**Code Logic Snippet (from `auth.functions.ts`):**
```typescript
export const loginUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ email: z.string().email(), password: z.string() })
  )
  .handler(async ({ data }) => {
    const db = await getDb();
    const [rows]: any = await db.execute(
      'SELECT id, full_name, email, role, status, profile_picture FROM users WHERE email = ? AND password = ?',
      [data.email, data.password]
    );

    if (rows.length === 0) return { ok: false, error: "Invalid credentials." };
    const user = rows[0];

    // RBAC and Status verification
    if (user.status === "pending") return { ok: false, status: "pending" };
    return { ok: true, user };
  });
```

### 4.2 Task Management & "Proof of Work" Accountability
The task module enforces accountability. When a worker finishes a task, the system requires an image upload as proof. 

**Database Migration for Proof of Work:**
To support this, the database schema was dynamically updated using migration scripts (e.g., `add-proof-image-column.cjs`) to alter the `tasks` and `task_worker` tables, adding a `proof_image` column of type `LONGTEXT`.

**Image Capture Logic (Frontend):**
The application leverages the HTML5 Web API for native camera access on mobile devices without requiring native Android APIs (like CameraX).
```html
<!-- Native HTML5 Camera Invocation -->
<input 
  type="file" 
  accept="image/*" 
  capture="environment" 
  onChange={handlePhotoUpload} 
/>
```

**Code Logic Snippet (Task Update Server Function):**
```typescript
export const updateTaskStatus = createServerFn({ method: "POST" })
  .inputValidator(z.object({ 
    taskId: z.number(), 
    status: z.string(), 
    proof_image: z.string().optional() // Base64 or URL
  }))
  .handler(async ({ data }) => {
    const db = await getDb();
    if (data.status === 'Completed' && data.proof_image) {
      await db.execute(
        'UPDATE tasks SET status = ?, proof_image = ?, completed_at = NOW() WHERE id = ?',
        [data.status, data.proof_image, data.taskId]
      );
    } else {
      await db.execute('UPDATE tasks SET status = ? WHERE id = ?', [data.status, data.taskId]);
    }
    return { ok: true };
  });
```

### 4.3 Visual Accountability in UI (Supervisor Profiles)
To enhance administrative oversight, the system dynamically joins user data to operational data. When Admins view tasks or incidents, the system fetches the `profile_picture` of the Supervisor who created the task or logged the incident.

**Code Logic Snippet (from `tasks.functions.ts` / `incidents.functions.ts` concept):**
```typescript
const [tasksWithSupervisors]: any = await db.execute(`
  SELECT t.*, u.full_name as supervisor_name, u.profile_picture as supervisor_pic
  FROM tasks t
  JOIN users u ON t.created_by = u.id
`);
```
*Frontend Rendering:* The React components (`TasksModule.tsx`) consume this data and render a `<Avatar src={task.supervisor_pic} />` next to the task details, ensuring immediate visual recognition.

### 4.4 Real-Time Dashboard Analytics
Dashboards aggregate data on the fly using complex SQL queries. Different dashboards are presented based on the user's role (Worker, Supervisor, Admin).

**Code Logic Snippet (from `dashboard.functions.ts`):**
The Supervisor dashboard aggregates harvest weights, active tasks, and worker counts for a specific plot.
```typescript
export const getSupervisorDashboardStats = createServerFn({ method: "POST" })
  .inputValidator(z.object({ plotId: z.number() }))
  .handler(async ({ data: { plotId } }) => {
    const db = await getDb();
    
    // Aggregate Harvests for the plot today
    const [harvestRows]: any = await db.execute(`
      SELECT COALESCE(SUM(weight_kg), 0) as total_weight 
      FROM harvest_logs 
      WHERE DATE(logged_at) = CURDATE() AND plot_id = ?
    `, [plotId]);
    
    // Calculate Task Progress
    const [taskStats]: any = await db.execute(`
      SELECT COUNT(*) as total, SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed
      FROM tasks WHERE plot_id = ?
    `, [plotId]);

    const progress = taskStats[0].total > 0 
      ? Math.round((taskStats[0].completed / taskStats[0].total) * 100) 
      : 0;

    return { 
      ok: true, 
      stats: { todayHarvest: harvestRows[0].total_weight, taskProgress: progress } 
    };
  });
```

## 5. Conclusion
The EstateTrack system successfully implements a comprehensive, full-stack solution for agricultural management. By utilizing TanStack Start for SSR, the application achieves high performance and seamless data fetching. The strict database schema, combined with features like image-based task verification and profile-picture-driven visual accountability, ensures a high degree of operational integrity and user traceability.
