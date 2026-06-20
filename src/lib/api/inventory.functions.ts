import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "./db.server";

// --- INVENTORY ---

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

// Update an existing inventory item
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

// Delete an inventory item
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

// Update inventory quantity (Use or Restock)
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

// --- REQUESTS ---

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

// UPDATED: Initiate return request with specific quantity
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
        // Return only the specified return_quantity back to inventory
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
