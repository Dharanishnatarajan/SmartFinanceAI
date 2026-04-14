import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, desc, asc, ilike, and, gte, lte, sql } from "drizzle-orm";
import {
  ListTransactionsQueryParams,
  CreateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  UpdateTransactionBody,
  DeleteTransactionParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/transactions", async (req, res) => {
  try {
    const query = ListTransactionsQueryParams.parse(req.query);
    const {
      type,
      category,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 20,
      sortBy = "date",
      sortOrder = "desc",
    } = query;

    const conditions = [];

    if (type) {
      conditions.push(eq(transactionsTable.type, type as "income" | "expense"));
    }
    if (category) {
      conditions.push(eq(transactionsTable.category, category));
    }
    if (startDate) {
      conditions.push(gte(transactionsTable.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(transactionsTable.date, endDate));
    }
    if (search) {
      conditions.push(ilike(transactionsTable.title, `%${search}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const validSortBy = ["date", "amount", "title", "createdAt"].includes(sortBy) ? sortBy : "date";
    const col = validSortBy === "createdAt" ? transactionsTable.createdAt :
                validSortBy === "amount" ? transactionsTable.amount :
                validSortBy === "title" ? transactionsTable.title :
                transactionsTable.date;

    const orderFn = sortOrder === "asc" ? asc(col) : desc(col);

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const offset = (pageNum - 1) * limitNum;

    const [data, [{ count }]] = await Promise.all([
      db.select().from(transactionsTable).where(whereClause).orderBy(orderFn).limit(limitNum).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(transactionsTable).where(whereClause),
    ]);

    const total = Number(count);
    const totalPages = Math.ceil(total / limitNum);

    res.json({
      data: data.map((t) => ({
        ...t,
        amount: Number(t.amount),
        createdAt: t.createdAt.toISOString(),
      })),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
    });
  } catch (err) {
    req.log.error({ err }, "Error listing transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions", async (req, res) => {
  try {
    const body = CreateTransactionBody.parse(req.body);
    const [transaction] = await db
      .insert(transactionsTable)
      .values({
        title: body.title,
        amount: String(body.amount),
        type: body.type as "income" | "expense",
        category: body.category,
        date: body.date,
        paymentMethod: body.paymentMethod as "UPI" | "Bank" | "Cash" | "Card",
        notes: body.notes,
      })
      .returning();

    res.status(201).json({
      ...transaction,
      amount: Number(transaction.amount),
      createdAt: transaction.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions/:id", async (req, res) => {
  try {
    const { id } = GetTransactionParams.parse({ id: Number(req.params.id) });
    const [transaction] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, id));
    if (!transaction) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }
    res.json({
      ...transaction,
      amount: Number(transaction.amount),
      createdAt: transaction.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error getting transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/transactions/:id", async (req, res) => {
  try {
    const { id } = UpdateTransactionParams.parse({ id: Number(req.params.id) });
    const body = UpdateTransactionBody.parse(req.body);

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = body.title;
    if (body.amount !== undefined) updateData.amount = String(body.amount);
    if (body.type !== undefined) updateData.type = body.type;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.date !== undefined) updateData.date = body.date;
    if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod;
    if (body.notes !== undefined) updateData.notes = body.notes;

    const [transaction] = await db
      .update(transactionsTable)
      .set(updateData)
      .where(eq(transactionsTable.id, id))
      .returning();

    if (!transaction) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }

    res.json({
      ...transaction,
      amount: Number(transaction.amount),
      createdAt: transaction.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/transactions/:id", async (req, res) => {
  try {
    const { id } = DeleteTransactionParams.parse({ id: Number(req.params.id) });
    await db.delete(transactionsTable).where(eq(transactionsTable.id, id));
    res.json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    req.log.error({ err }, "Error deleting transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
