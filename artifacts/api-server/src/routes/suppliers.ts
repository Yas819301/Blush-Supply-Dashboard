import { Router } from "express";
import { db, suppliersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/suppliers", requireAuth, async (req, res) => {
  try {
    const suppliers = await db.select().from(suppliersTable).orderBy(suppliersTable.createdAt);
    return res.json(suppliers.map(s => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/suppliers", requireAuth, async (req, res) => {
  try {
    const { name, category, contactName, email, phone, country, address, notes, status } = req.body;
    if (!name || !category || !contactName || !email || !phone || !country || !status) {
      return res.status(400).json({ error: "Required fields missing" });
    }
    const [supplier] = await db.insert(suppliersTable).values({
      name, category, contactName, email, phone, country, address, notes, status,
    }).returning();
    return res.status(201).json({ ...supplier, createdAt: supplier.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/suppliers/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [supplier] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, id)).limit(1);
    if (!supplier) return res.status(404).json({ error: "Supplier not found" });
    return res.json({ ...supplier, createdAt: supplier.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/suppliers/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, category, contactName, email, phone, country, address, notes, status } = req.body;
    const [supplier] = await db.update(suppliersTable)
      .set({ name, category, contactName, email, phone, country, address, notes, status })
      .where(eq(suppliersTable.id, id))
      .returning();
    if (!supplier) return res.status(404).json({ error: "Supplier not found" });
    return res.json({ ...supplier, createdAt: supplier.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/suppliers/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(suppliersTable).where(eq(suppliersTable.id, id));
    return res.json({ message: "Supplier deleted" });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
