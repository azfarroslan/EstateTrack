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
