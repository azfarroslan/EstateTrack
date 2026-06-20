import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// Fetch all users for approval management
export const getAllUsers = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const db = await getDb();
      const [rows]: any = await db.execute('SELECT id, full_name, id_passport, nationality, email, role, status, profile_picture, created_at FROM users');
      
      // Fetch ALL plot assignments in ONE query instead of a loop
      const [plotAssignments]: any = await db.execute('SELECT user_id, plot_id FROM user_plot');
      
      // Map assignments to users in memory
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

// Update a user (Admin only)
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
      
      // Sync plots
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

// Delete a user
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

// Approve a user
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
      
      // Update user status and role
      await db.execute(
        'UPDATE users SET role = ?, status = ? WHERE id = ?',
        [data.role, 'active', data.id]
      );
      
      // Clear old plot assignments and insert new ones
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

// Deny a user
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
