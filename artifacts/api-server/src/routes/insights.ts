import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import { GetSummaryQueryParams, GetChartDataQueryParams, GetCategoryBreakdownQueryParams } from "@workspace/api-zod";

const router = Router();

function getDateRange(period: "daily" | "weekly" | "monthly") {
  const now = new Date();
  let start: Date;
  if (period === "daily") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "weekly") {
    const day = now.getDay();
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: now.toISOString().split("T")[0],
  };
}

function getPrevDateRange(period: "daily" | "weekly" | "monthly") {
  const now = new Date();
  let start: Date;
  let end: Date;
  if (period === "daily") {
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    start = new Date(end);
  } else if (period === "weekly") {
    const day = now.getDay();
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day - 1);
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day - 7);
  } else {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
  }
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  };
}

router.get("/insights/summary", async (req, res) => {
  try {
    const query = GetSummaryQueryParams.parse(req.query);
    const period = (query.period ?? "monthly") as "daily" | "weekly" | "monthly";
    const { startDate, endDate } = getDateRange(period);
    const prev = getPrevDateRange(period);

    const periodCondition = and(
      gte(transactionsTable.date, startDate),
      lte(transactionsTable.date, endDate)
    );

    const prevCondition = and(
      gte(transactionsTable.date, prev.startDate),
      lte(transactionsTable.date, prev.endDate)
    );

    const [current, previous, totalCount] = await Promise.all([
      db
        .select({
          type: transactionsTable.type,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(periodCondition)
        .groupBy(transactionsTable.type),
      db
        .select({
          type: transactionsTable.type,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(prevCondition)
        .groupBy(transactionsTable.type),
      db.select({ count: sql<number>`count(*)` }).from(transactionsTable).where(periodCondition),
    ]);

    const totalIncome = Number(current.find((r) => r.type === "income")?.total ?? 0);
    const totalExpenses = Number(current.find((r) => r.type === "expense")?.total ?? 0);
    const prevIncome = Number(previous.find((r) => r.type === "income")?.total ?? 0);
    const prevExpenses = Number(previous.find((r) => r.type === "expense")?.total ?? 0);

    const totalBalance = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
    const incomeChange = prevIncome > 0 ? ((totalIncome - prevIncome) / prevIncome) * 100 : 0;
    const expenseChange = prevExpenses > 0 ? ((totalExpenses - prevExpenses) / prevExpenses) * 100 : 0;
    const balanceChange = prevIncome - prevExpenses !== 0 ? ((totalBalance - (prevIncome - prevExpenses)) / Math.abs(prevIncome - prevExpenses)) * 100 : 0;

    res.json({
      totalBalance,
      totalIncome,
      totalExpenses,
      savingsRate: Math.round(savingsRate * 100) / 100,
      transactionCount: Number(totalCount[0]?.count ?? 0),
      incomeChange: Math.round(incomeChange * 100) / 100,
      expenseChange: Math.round(expenseChange * 100) / 100,
      balanceChange: Math.round(balanceChange * 100) / 100,
    });
  } catch (err) {
    req.log.error({ err }, "Error getting summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/insights/chart-data", async (req, res) => {
  try {
    const query = GetChartDataQueryParams.parse(req.query);
    const period = (query.period ?? "monthly") as "daily" | "weekly" | "monthly";

    let labels: string[];
    let dateRanges: { label: string; start: string; end: string }[];
    const now = new Date();

    if (period === "daily") {
      // Last 7 days
      dateRanges = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
        const ds = d.toISOString().split("T")[0];
        return { label: d.toLocaleDateString("en-IN", { weekday: "short" }), start: ds, end: ds };
      });
    } else if (period === "weekly") {
      // Last 8 weeks
      dateRanges = Array.from({ length: 8 }, (_, i) => {
        const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (7 - i) * 7 + 6);
        const weekStart = new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate() - 6);
        return {
          label: `W${i + 1}`,
          start: weekStart.toISOString().split("T")[0],
          end: weekEnd.toISOString().split("T")[0],
        };
      });
    } else {
      // Last 6 months
      dateRanges = Array.from({ length: 6 }, (_, i) => {
        const month = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
        return {
          label: month.toLocaleDateString("en-IN", { month: "short" }),
          start: month.toISOString().split("T")[0],
          end: monthEnd.toISOString().split("T")[0],
        };
      });
    }

    labels = dateRanges.map((r) => r.label);

    const allData = await Promise.all(
      dateRanges.map(async (range) => {
        const rows = await db
          .select({
            type: transactionsTable.type,
            total: sql<number>`coalesce(sum(cast(amount as numeric)), 0)`,
          })
          .from(transactionsTable)
          .where(and(gte(transactionsTable.date, range.start), lte(transactionsTable.date, range.end)))
          .groupBy(transactionsTable.type);

        const income = Number(rows.find((r) => r.type === "income")?.total ?? 0);
        const expense = Number(rows.find((r) => r.type === "expense")?.total ?? 0);
        return { label: range.label, income, expense };
      })
    );

    res.json({ barData: allData, lineData: allData });
  } catch (err) {
    req.log.error({ err }, "Error getting chart data");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/insights/category-breakdown", async (req, res) => {
  try {
    const query = GetCategoryBreakdownQueryParams.parse(req.query);
    const period = (query.period ?? "monthly") as "daily" | "weekly" | "monthly";
    const { startDate, endDate } = getDateRange(period);

    const rows = await db
      .select({
        category: transactionsTable.category,
        total: sql<number>`sum(cast(amount as numeric))`,
        count: sql<number>`count(*)`,
      })
      .from(transactionsTable)
      .where(
        and(
          gte(transactionsTable.date, startDate),
          lte(transactionsTable.date, endDate),
          eq(transactionsTable.type, "expense")
        )
      )
      .groupBy(transactionsTable.category)
      .orderBy(desc(sql`sum(cast(amount as numeric))`));

    const totalExpenses = rows.reduce((sum, r) => sum + Number(r.total), 0);

    const colors = [
      "#6366F1", "#8B5CF6", "#EC4899", "#EF4444", "#F97316",
      "#EAB308", "#22C55E", "#14B8A6", "#06B6D4", "#3B82F6",
    ];

    const breakdown = rows.map((r, i) => ({
      category: r.category,
      amount: Number(r.total),
      percentage: totalExpenses > 0 ? Math.round((Number(r.total) / totalExpenses) * 100 * 10) / 10 : 0,
      color: colors[i % colors.length],
      count: Number(r.count),
    }));

    res.json(breakdown);
  } catch (err) {
    req.log.error({ err }, "Error getting category breakdown");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/insights/ai-insights", async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const endOfMonth = now.toISOString().split("T")[0];

    const [monthly, topCategory] = await Promise.all([
      db
        .select({
          type: transactionsTable.type,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(and(gte(transactionsTable.date, startOfMonth), lte(transactionsTable.date, endOfMonth)))
        .groupBy(transactionsTable.type),
      db
        .select({
          category: transactionsTable.category,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(and(
          gte(transactionsTable.date, startOfMonth),
          lte(transactionsTable.date, endOfMonth),
          eq(transactionsTable.type, "expense")
        ))
        .groupBy(transactionsTable.category)
        .orderBy(desc(sql`sum(cast(amount as numeric))`))
        .limit(1),
    ]);

    const income = Number(monthly.find((r) => r.type === "income")?.total ?? 0);
    const expenses = Number(monthly.find((r) => r.type === "expense")?.total ?? 0);
    const saved = income - expenses;
    const savingsRate = income > 0 ? (saved / income) * 100 : 0;

    const insights: Array<{ id: string; type: string; title: string; description: string; icon: string }> = [];

    if (saved > 0) {
      insights.push({
        id: "saving-1",
        type: "achievement",
        title: `You saved ₹${Math.round(saved).toLocaleString("en-IN")} this month`,
        description: `Your savings rate is ${savingsRate.toFixed(1)}% — ${savingsRate >= 20 ? "excellent work keeping expenses in check!" : "try to push it above 20% for better financial health."}`,
        icon: "TrendingUp",
      });
    }

    if (topCategory[0]) {
      insights.push({
        id: "spending-1",
        type: expenses > income * 0.7 ? "warning" : "tip",
        title: `Highest spend: ${topCategory[0].category}`,
        description: `You spent ₹${Math.round(Number(topCategory[0].total)).toLocaleString("en-IN")} on ${topCategory[0].category} this month. ${Number(topCategory[0].total) > income * 0.3 ? "Consider reducing this category." : "This looks reasonable."}`,
        icon: "PieChart",
      });
    }

    if (savingsRate < 10 && income > 0) {
      insights.push({
        id: "budget-1",
        type: "warning",
        title: "Low savings rate detected",
        description: `You are saving only ${savingsRate.toFixed(1)}% of your income. Financial experts recommend saving at least 20%. Review your recurring expenses.`,
        icon: "AlertTriangle",
      });
    } else if (savingsRate >= 30) {
      insights.push({
        id: "budget-2",
        type: "achievement",
        title: "Outstanding savings discipline",
        description: `You are saving ${savingsRate.toFixed(1)}% of your income — well above the recommended 20%. Consider investing the surplus for long-term growth.`,
        icon: "Award",
      });
    }

    insights.push({
      id: "tip-1",
      type: "tip",
      title: "Use UPI for small transactions",
      description: "UPI payments are instant, free, and create automatic transaction records. Link your bank account and track spending in real time.",
      icon: "Smartphone",
    });

    res.json(insights);
  } catch (err) {
    req.log.error({ err }, "Error getting AI insights");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
