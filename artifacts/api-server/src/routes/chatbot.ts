import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import { SendChatMessageBody } from "@workspace/api-zod";

const router = Router();

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function getThisWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  const end = now;
  return {
    start: start.toISOString().split("T")[0],
    end: end.toISOString().split("T")[0],
  };
}

function getThisMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    start: start.toISOString().split("T")[0],
    end: now.toISOString().split("T")[0],
  };
}

router.post("/chatbot/message", async (req, res) => {
  try {
    const { message } = SendChatMessageBody.parse(req.body);
    const msg = message.toLowerCase();

    const { start: weekStart, end: weekEnd } = getThisWeekRange();
    const { start: monthStart, end: monthEnd } = getThisMonthRange();

    // Fetch relevant data upfront
    const [weekData, monthData, topCategory, allCategories] = await Promise.all([
      db
        .select({
          type: transactionsTable.type,
          total: sql<number>`coalesce(sum(cast(amount as numeric)), 0)`,
        })
        .from(transactionsTable)
        .where(and(gte(transactionsTable.date, weekStart), lte(transactionsTable.date, weekEnd)))
        .groupBy(transactionsTable.type),
      db
        .select({
          type: transactionsTable.type,
          total: sql<number>`coalesce(sum(cast(amount as numeric)), 0)`,
        })
        .from(transactionsTable)
        .where(and(gte(transactionsTable.date, monthStart), lte(transactionsTable.date, monthEnd)))
        .groupBy(transactionsTable.type),
      db
        .select({
          category: transactionsTable.category,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(and(
          gte(transactionsTable.date, monthStart),
          lte(transactionsTable.date, monthEnd),
          eq(transactionsTable.type, "expense")
        ))
        .groupBy(transactionsTable.category)
        .orderBy(desc(sql`sum(cast(amount as numeric))`))
        .limit(3),
      db
        .select({
          category: transactionsTable.category,
          total: sql<number>`sum(cast(amount as numeric))`,
        })
        .from(transactionsTable)
        .where(and(gte(transactionsTable.date, monthStart), lte(transactionsTable.date, monthEnd), eq(transactionsTable.type, "expense")))
        .groupBy(transactionsTable.category)
        .orderBy(desc(sql`sum(cast(amount as numeric))`)),
    ]);

    const weekExpense = Number(weekData.find((r) => r.type === "expense")?.total ?? 0);
    const weekIncome = Number(weekData.find((r) => r.type === "income")?.total ?? 0);
    const monthIncome = Number(monthData.find((r) => r.type === "income")?.total ?? 0);
    const monthExpense = Number(monthData.find((r) => r.type === "expense")?.total ?? 0);
    const saved = monthIncome - monthExpense;
    const savingsRate = monthIncome > 0 ? ((saved / monthIncome) * 100).toFixed(1) : "0";

    let reply = "";
    let suggestions: string[] = [];

    if (msg.includes("spend") && (msg.includes("week") || msg.includes("this week"))) {
      reply = `This week you spent ${formatINR(weekExpense)}${weekIncome > 0 ? ` and earned ${formatINR(weekIncome)}` : ""}. ${weekExpense > weekIncome && weekIncome > 0 ? "Your expenses exceeded income this week — try to cut back a bit." : "Good job keeping expenses in check!"}`;
      suggestions = ["How much did I spend this month?", "Where am I spending the most?", "What is my savings rate?"];
    } else if (msg.includes("spend") && msg.includes("month")) {
      reply = `This month you spent ${formatINR(monthExpense)} against income of ${formatINR(monthIncome)}. Your net ${saved >= 0 ? `savings are ${formatINR(saved)}` : `deficit is ${formatINR(Math.abs(saved))}`}.`;
      suggestions = ["Where am I spending the most?", "What is my savings rate?", "How much did I spend this week?"];
    } else if (msg.includes("most") || msg.includes("highest") || msg.includes("top") || msg.includes("category")) {
      if (topCategory.length > 0) {
        const top = topCategory[0];
        const topList = topCategory.map((c) => `${c.category}: ${formatINR(Number(c.total))}`).join(", ");
        reply = `Your highest spending category this month is ${top.category} at ${formatINR(Number(top.total))}. Top 3 categories: ${topList}. ${Number(top.total) > monthIncome * 0.3 ? "Consider reducing spending in " + top.category + "." : "Your spending is well distributed."}`;
      } else {
        reply = "No expense data found for this month yet. Add some transactions to get insights!";
      }
      suggestions = ["How much did I spend this month?", "What is my savings rate?", "Show income vs expenses"];
    } else if (msg.includes("saving") || msg.includes("savings rate") || msg.includes("save")) {
      reply = `Your savings rate this month is ${savingsRate}%. You saved ${formatINR(saved >= 0 ? saved : 0)} out of ${formatINR(monthIncome)}. ${Number(savingsRate) >= 20 ? "Excellent! You are meeting the recommended 20% savings target." : "Financial experts recommend saving at least 20% of income. Try to reduce expenses."}`;
      suggestions = ["Where am I spending the most?", "How can I improve my savings?", "Show expense breakdown"];
    } else if (msg.includes("income") || msg.includes("earn")) {
      reply = `This month your total income is ${formatINR(monthIncome)}. This week you earned ${formatINR(weekIncome)}. ${monthIncome > monthExpense ? "Great — your income exceeds expenses!" : "Your expenses are higher than income this month. Review your budget."}`;
      suggestions = ["What is my savings rate?", "How much did I spend this month?", "Show income trend"];
    } else if (msg.includes("balance")) {
      reply = `Your current balance (income minus expenses) this month is ${formatINR(monthIncome - monthExpense)}. Total income: ${formatINR(monthIncome)}, Total expenses: ${formatINR(monthExpense)}.`;
      suggestions = ["What is my savings rate?", "Where am I spending the most?", "How much did I earn?"];
    } else if (msg.includes("reduce") || msg.includes("cut") || msg.includes("budget") || msg.includes("improve")) {
      const topCat = topCategory[0];
      reply = `To improve your finances: 1) Your biggest expense is ${topCat ? topCat.category + " (" + formatINR(Number(topCat.total)) + ")" : "unknown"} — review if it can be reduced. 2) Your current savings rate is ${savingsRate}% — aim for 20%+. 3) Consider switching more payments to UPI for better tracking. 4) Review subscriptions and recurring charges monthly.`;
      suggestions = ["What is my savings rate?", "Where am I spending the most?", "Show expense breakdown"];
    } else if (msg.includes("upi") || msg.includes("payment method")) {
      reply = "UPI (Unified Payments Interface) transactions are tracked in real time in this dashboard. Transactions via Google Pay, PhonePe, and Paytm all show up under the UPI payment method. Use the UPI Simulator to auto-generate sample transactions!";
      suggestions = ["How much did I spend via UPI?", "Show my transaction history", "What is my balance?"];
    } else if (msg.includes("hello") || msg.includes("hi") || msg.includes("hey") || msg.includes("help")) {
      reply = `Hello! I am your Smart Finance AI assistant. I can help you understand your spending, income, and savings. Here are some things you can ask me:`;
      suggestions = [
        "How much did I spend this week?",
        "Where am I spending the most?",
        "What is my savings rate?",
        "How much did I earn this month?",
        "Show me my balance",
      ];
    } else {
      reply = `I understand you asked about "${message}". I can help with questions about your spending, income, savings rate, and budgeting. This month: Income ${formatINR(monthIncome)}, Expenses ${formatINR(monthExpense)}, Savings ${formatINR(Math.max(0, saved))}.`;
      suggestions = [
        "How much did I spend this week?",
        "Where am I spending the most?",
        "What is my savings rate?",
      ];
    }

    res.json({ reply, suggestions });
  } catch (err) {
    req.log.error({ err }, "Error processing chatbot message");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
