import { Router } from "express";
import { db, suppliersTable, ordersTable, inventoryTable } from "@workspace/db";
import { eq, sql, count, sum } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/kpis", requireAuth, async (req, res) => {
  try {
    const [totalSuppliersRow] = await db.select({ count: count() }).from(suppliersTable);
    const [activeSuppliersRow] = await db.select({ count: count() }).from(suppliersTable).where(eq(suppliersTable.status, "active"));
    const [totalOrdersRow] = await db.select({ count: count() }).from(ordersTable);
    const [pendingOrdersRow] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending"));
    const [revenueRow] = await db.select({ total: sum(ordersTable.totalAmount) }).from(ordersTable);
    const [lowStockRow] = await db.select({ count: count() }).from(inventoryTable).where(sql`${inventoryTable.quantity} <= ${inventoryTable.minQuantity}`);

    return res.json({
      totalSuppliers: totalSuppliersRow.count,
      activeSuppliers: activeSuppliersRow.count,
      totalOrders: totalOrdersRow.count,
      pendingOrders: pendingOrdersRow.count,
      totalRevenue: parseFloat(revenueRow.total ?? "0"),
      lowStockItems: lowStockRow.count,
      monthlyOrdersChange: 12.5,
      revenueChange: 8.3,
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/charts", requireAuth, async (req, res) => {
  try {
    const ordersByMonth = await db.execute(sql`
      SELECT TO_CHAR(created_at, 'Mon YYYY') as month,
             EXTRACT(YEAR FROM created_at) as year,
             EXTRACT(MONTH FROM created_at) as month_num,
             COALESCE(SUM(total_amount::numeric), 0) as total,
             COUNT(*) as count
      FROM orders
      GROUP BY 1, 2, 3
      ORDER BY year, month_num
      LIMIT 12
    `);

    const ordersByStatus = await db.execute(sql`
      SELECT status, COUNT(*) as count FROM orders GROUP BY status
    `);

    const topSuppliers = await db.execute(sql`
      SELECT s.name as supplier_name, COALESCE(SUM(o.total_amount::numeric), 0) as total_amount, COUNT(o.id) as order_count
      FROM suppliers s LEFT JOIN orders o ON s.id = o.supplier_id
      GROUP BY s.id, s.name ORDER BY total_amount DESC LIMIT 5
    `);

    const inventoryByCategory = await db.execute(sql`
      SELECT category, COUNT(*) as total_items, COALESCE(SUM(unit_price::numeric * quantity), 0) as total_value
      FROM inventory GROUP BY category ORDER BY total_value DESC
    `);

    return res.json({
      ordersByMonth: (ordersByMonth.rows as Record<string, unknown>[]).map(r => ({
        month: r.month,
        total: parseFloat(String(r.total)),
        count: parseInt(String(r.count)),
      })),
      ordersByStatus: (ordersByStatus.rows as Record<string, unknown>[]).map(r => ({
        status: r.status,
        count: parseInt(String(r.count)),
      })),
      topSuppliers: (topSuppliers.rows as Record<string, unknown>[]).map(r => ({
        supplierName: r.supplier_name,
        totalAmount: parseFloat(String(r.total_amount)),
        orderCount: parseInt(String(r.order_count)),
      })),
      inventoryByCategory: (inventoryByCategory.rows as Record<string, unknown>[]).map(r => ({
        category: r.category,
        totalItems: parseInt(String(r.total_items)),
        totalValue: parseFloat(String(r.total_value)),
      })),
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
