import { Router } from "express";
import { db, ordersTable, suppliersTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function formatOrder(order: typeof ordersTable.$inferSelect, supplierName: string) {
  return {
    id: order.id,
    supplierId: order.supplierId,
    supplierName,
    orderNumber: order.orderNumber,
    totalAmount: parseFloat(order.totalAmount),
    status: order.status,
    category: order.category,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    expectedDate: order.expectedDate.toISOString(),
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
  };
}

router.get("/orders", requireAuth, async (req, res) => {
  try {
    const { supplierId, status, startDate, endDate } = req.query;
    const conditions = [];
    if (supplierId) conditions.push(eq(ordersTable.supplierId, parseInt(supplierId as string)));
    if (status) conditions.push(eq(ordersTable.status, status as "pending" | "confirmed" | "shipped" | "delivered" | "cancelled"));
    if (startDate) conditions.push(gte(ordersTable.createdAt, new Date(startDate as string)));
    if (endDate) conditions.push(lte(ordersTable.createdAt, new Date(endDate as string)));

    const rows = await db
      .select({ order: ordersTable, supplierName: suppliersTable.name })
      .from(ordersTable)
      .leftJoin(suppliersTable, eq(ordersTable.supplierId, suppliersTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(ordersTable.createdAt);

    return res.json(rows.map(r => formatOrder(r.order, r.supplierName ?? "Unknown")));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders", requireAuth, async (req, res) => {
  try {
    const { supplierId, totalAmount, status, category, notes, expectedDate } = req.body;
    if (!supplierId || totalAmount === undefined || !status || !category || !expectedDate) {
      return res.status(400).json({ error: "Required fields missing" });
    }
    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const [order] = await db.insert(ordersTable).values({
      supplierId: parseInt(supplierId),
      orderNumber,
      totalAmount: String(totalAmount),
      status,
      category,
      notes,
      expectedDate: new Date(expectedDate),
    }).returning();

    const [supplier] = await db.select({ name: suppliersTable.name }).from(suppliersTable).where(eq(suppliersTable.id, order.supplierId)).limit(1);
    return res.status(201).json(formatOrder(order, supplier?.name ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [row] = await db
      .select({ order: ordersTable, supplierName: suppliersTable.name })
      .from(ordersTable)
      .leftJoin(suppliersTable, eq(ordersTable.supplierId, suppliersTable.id))
      .where(eq(ordersTable.id, id))
      .limit(1);
    if (!row) return res.status(404).json({ error: "Order not found" });
    return res.json(formatOrder(row.order, row.supplierName ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/orders/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { supplierId, totalAmount, status, category, notes, expectedDate } = req.body;
    const updates: Record<string, unknown> = {};
    if (supplierId !== undefined) updates.supplierId = parseInt(supplierId);
    if (totalAmount !== undefined) updates.totalAmount = String(totalAmount);
    if (status) updates.status = status;
    if (category) updates.category = category;
    if (notes !== undefined) updates.notes = notes;
    if (expectedDate) updates.expectedDate = new Date(expectedDate);
    if (status === "delivered") updates.deliveredAt = new Date();

    const [order] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
    if (!order) return res.status(404).json({ error: "Order not found" });
    const [supplier] = await db.select({ name: suppliersTable.name }).from(suppliersTable).where(eq(suppliersTable.id, order.supplierId)).limit(1);
    return res.json(formatOrder(order, supplier?.name ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/orders/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(ordersTable).where(eq(ordersTable.id, id));
    return res.json({ message: "Order deleted" });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
