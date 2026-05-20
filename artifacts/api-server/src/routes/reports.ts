import { Router } from "express";
import { db, ordersTable, inventoryTable, suppliersTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/reports/orders", requireAuth, async (req, res) => {
  try {
    const { startDate, endDate, supplierId, status, category } = req.query;
    const conditions = [];
    if (startDate) conditions.push(gte(ordersTable.createdAt, new Date(startDate as string)));
    if (endDate) conditions.push(lte(ordersTable.createdAt, new Date(endDate as string)));
    if (supplierId) conditions.push(eq(ordersTable.supplierId, parseInt(supplierId as string)));
    if (status) conditions.push(eq(ordersTable.status, status as "pending" | "confirmed" | "shipped" | "delivered" | "cancelled"));
    if (category) conditions.push(eq(ordersTable.category, category as string));

    const rows = await db
      .select({ order: ordersTable, supplierName: suppliersTable.name })
      .from(ordersTable)
      .leftJoin(suppliersTable, eq(ordersTable.supplierId, suppliersTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(ordersTable.createdAt);

    const orders = rows.map(r => ({
      id: r.order.id,
      supplierId: r.order.supplierId,
      supplierName: r.supplierName ?? "Unknown",
      orderNumber: r.order.orderNumber,
      totalAmount: parseFloat(r.order.totalAmount),
      status: r.order.status,
      category: r.order.category,
      notes: r.order.notes,
      createdAt: r.order.createdAt.toISOString(),
      expectedDate: r.order.expectedDate.toISOString(),
      deliveredAt: r.order.deliveredAt ? r.order.deliveredAt.toISOString() : null,
    }));

    const totalAmount = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const byStatus: Record<string, { count: number; amount: number }> = {};
    const byCategory: Record<string, { count: number; amount: number }> = {};

    for (const o of orders) {
      if (!byStatus[o.status]) byStatus[o.status] = { count: 0, amount: 0 };
      byStatus[o.status].count++;
      byStatus[o.status].amount += o.totalAmount;

      if (!byCategory[o.category]) byCategory[o.category] = { count: 0, amount: 0 };
      byCategory[o.category].count++;
      byCategory[o.category].amount += o.totalAmount;
    }

    return res.json({
      orders,
      summary: {
        totalOrders: orders.length,
        totalAmount,
        averageAmount: orders.length > 0 ? totalAmount / orders.length : 0,
        byStatus: Object.entries(byStatus).map(([status, data]) => ({ status, ...data })),
        byCategory: Object.entries(byCategory).map(([category, data]) => ({ category, ...data })),
      },
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/inventory", requireAuth, async (req, res) => {
  try {
    const { category, supplierId } = req.query;
    const conditions = [];
    if (category) conditions.push(eq(inventoryTable.category, category as string));
    if (supplierId) conditions.push(eq(inventoryTable.supplierId, parseInt(supplierId as string)));

    const rows = await db
      .select({ item: inventoryTable, supplierName: suppliersTable.name })
      .from(inventoryTable)
      .leftJoin(suppliersTable, eq(inventoryTable.supplierId, suppliersTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(inventoryTable.category);

    const items = rows.map(r => ({
      id: r.item.id,
      name: r.item.name,
      sku: r.item.sku,
      category: r.item.category,
      quantity: r.item.quantity,
      minQuantity: r.item.minQuantity,
      unitPrice: parseFloat(r.item.unitPrice),
      supplierId: r.item.supplierId,
      supplierName: r.supplierName ?? "Unknown",
      description: r.item.description,
      createdAt: r.item.createdAt.toISOString(),
    }));

    const byCategory: Record<string, { count: number; value: number }> = {};
    let lowStockCount = 0;
    let totalValue = 0;

    for (const item of items) {
      const val = item.quantity * item.unitPrice;
      totalValue += val;
      if (item.quantity <= item.minQuantity) lowStockCount++;
      if (!byCategory[item.category]) byCategory[item.category] = { count: 0, value: 0 };
      byCategory[item.category].count++;
      byCategory[item.category].value += val;
    }

    return res.json({
      items,
      summary: {
        totalItems: items.length,
        totalValue,
        lowStockCount,
        byCategory: Object.entries(byCategory).map(([category, data]) => ({ category, ...data })),
      },
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
