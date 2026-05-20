import { Router } from "express";
import { db, inventoryTable, suppliersTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function formatItem(item: typeof inventoryTable.$inferSelect, supplierName: string) {
  return {
    id: item.id,
    name: item.name,
    sku: item.sku,
    category: item.category,
    quantity: item.quantity,
    minQuantity: item.minQuantity,
    unitPrice: parseFloat(item.unitPrice),
    supplierId: item.supplierId,
    supplierName,
    description: item.description,
    createdAt: item.createdAt.toISOString(),
  };
}

router.get("/inventory", requireAuth, async (req, res) => {
  try {
    const { supplierId, category, lowStock } = req.query;
    const conditions = [];
    if (supplierId) conditions.push(eq(inventoryTable.supplierId, parseInt(supplierId as string)));
    if (category) conditions.push(eq(inventoryTable.category, category as string));
    if (lowStock === "true") conditions.push(sql`${inventoryTable.quantity} <= ${inventoryTable.minQuantity}`);

    const rows = await db
      .select({ item: inventoryTable, supplierName: suppliersTable.name })
      .from(inventoryTable)
      .leftJoin(suppliersTable, eq(inventoryTable.supplierId, suppliersTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(inventoryTable.createdAt);

    return res.json(rows.map(r => formatItem(r.item, r.supplierName ?? "Unknown")));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/inventory", requireAuth, async (req, res) => {
  try {
    const { name, sku, category, quantity, minQuantity, unitPrice, supplierId, description } = req.body;
    if (!name || !sku || !category || quantity === undefined || minQuantity === undefined || unitPrice === undefined || !supplierId) {
      return res.status(400).json({ error: "Required fields missing" });
    }
    const [item] = await db.insert(inventoryTable).values({
      name, sku, category,
      quantity: parseInt(quantity),
      minQuantity: parseInt(minQuantity),
      unitPrice: String(unitPrice),
      supplierId: parseInt(supplierId),
      description,
    }).returning();
    const [supplier] = await db.select({ name: suppliersTable.name }).from(suppliersTable).where(eq(suppliersTable.id, item.supplierId)).limit(1);
    return res.status(201).json(formatItem(item, supplier?.name ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/inventory/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [row] = await db
      .select({ item: inventoryTable, supplierName: suppliersTable.name })
      .from(inventoryTable)
      .leftJoin(suppliersTable, eq(inventoryTable.supplierId, suppliersTable.id))
      .where(eq(inventoryTable.id, id))
      .limit(1);
    if (!row) return res.status(404).json({ error: "Item not found" });
    return res.json(formatItem(row.item, row.supplierName ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/inventory/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, sku, category, quantity, minQuantity, unitPrice, supplierId, description } = req.body;
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (sku !== undefined) updates.sku = sku;
    if (category !== undefined) updates.category = category;
    if (quantity !== undefined) updates.quantity = parseInt(quantity);
    if (minQuantity !== undefined) updates.minQuantity = parseInt(minQuantity);
    if (unitPrice !== undefined) updates.unitPrice = String(unitPrice);
    if (supplierId !== undefined) updates.supplierId = parseInt(supplierId);
    if (description !== undefined) updates.description = description;

    const [item] = await db.update(inventoryTable).set(updates).where(eq(inventoryTable.id, id)).returning();
    if (!item) return res.status(404).json({ error: "Item not found" });
    const [supplier] = await db.select({ name: suppliersTable.name }).from(suppliersTable).where(eq(suppliersTable.id, item.supplierId)).limit(1);
    return res.json(formatItem(item, supplier?.name ?? "Unknown"));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/inventory/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(inventoryTable).where(eq(inventoryTable.id, id));
    return res.json({ message: "Item deleted" });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
