import { Router } from "express";
import { db, categoriesTable, transactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  CreateCategoryBody,
  DeleteCategoryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/categories", async (req, res) => {
  try {
    const categories = await db.select().from(categoriesTable);

    const enriched = await Promise.all(
      categories.map(async (cat) => {
        const [stats] = await db
          .select({
            count: sql<number>`count(*)`,
            total: sql<number>`coalesce(sum(cast(amount as numeric)), 0)`,
          })
          .from(transactionsTable)
          .where(eq(transactionsTable.category, cat.name));

        return {
          ...cat,
          transactionCount: Number(stats?.count ?? 0),
          totalAmount: Number(stats?.total ?? 0),
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Error listing categories");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const body = CreateCategoryBody.parse(req.body);
    const [category] = await db
      .insert(categoriesTable)
      .values({
        name: body.name,
        color: body.color,
        icon: body.icon,
        type: body.type as "income" | "expense" | "both",
      })
      .returning();

    res.status(201).json({ ...category, transactionCount: 0, totalAmount: 0 });
  } catch (err) {
    req.log.error({ err }, "Error creating category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    const { id } = DeleteCategoryParams.parse({ id: Number(req.params.id) });
    await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    res.json({ success: true, message: "Category deleted" });
  } catch (err) {
    req.log.error({ err }, "Error deleting category");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
