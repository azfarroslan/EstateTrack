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
      
      // Fetch ALL worker assignments in ONE query instead of a loop
      const [workerAssignments]: any = await db.execute(`
        SELECT tw.task_id, u.id, u.full_name, tw.status, tw.proof_image 
        FROM task_worker tw 
        JOIN users u ON tw.user_id = u.id
      `);
      
      // Map assignments to tasks in memory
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

// Supervisor delegates task to one or multiple workers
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

// Worker submits task back to supervisor
export const submitTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ taskId: z.number(), userId: z.number(), proofImage: z.string().optional() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      // Update the specific worker's status and proof_image
      await db.execute(
        'UPDATE task_worker SET status = ?, proof_image = ? WHERE task_id = ? AND user_id = ?',
        ['Submitted', data.proofImage || null, data.taskId, data.userId]
      );
      
      // Check if all workers assigned to this task are done
      const [pendingRows]: any = await db.execute(
        'SELECT COUNT(*) as count FROM task_worker WHERE task_id = ? AND status = ?',
        [data.taskId, 'Assigned']
      );
      
      if (pendingRows[0].count === 0) {
        // All workers submitted, update main task status
        await db.execute('UPDATE tasks SET status = ? WHERE id = ?', ['Submitted', data.taskId]);
      }
      
      return { ok: true };
    } catch (error) {
      console.error("Database SubmitTask Error:", error);
      return { ok: false, error: "Failed to submit task." };
    }
  });

// Supervisor confirms task is completed
export const confirmTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number(), proofImage: z.string().optional() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      
      // If proofImage isn't explicitly provided, find the proof_image from task_worker table and copy it to tasks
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

// Admin updates task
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

// Admin deletes task
export const deleteTask = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    try {
      const db = await getDb();
      // Delete from task_worker first due to foreign key constraints if any (or just to be clean)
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
