import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useGetSummary,
  getGetSummaryQueryKey,
  useGetChartData,
  getGetChartDataQueryKey,
  useGetCategoryBreakdown,
  getGetCategoryBreakdownQueryKey,
  useGetAiInsights,
  getGetAiInsightsQueryKey,
  useListTransactions,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { formatINR, formatDate } from "@/lib/format";
import {
  ArrowDownRight,
  ArrowUpRight,
  Wallet,
  TrendingUp,
  TrendingDown,
  Percent,
  Lightbulb,
  CheckCircle2,
  Bot,
  CalendarRange,
  ArrowRight,
  AlertTriangle,
  Award,
  PieChart,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart as RPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Period = "daily" | "weekly" | "monthly";

const INSIGHT_ICONS: Record<string, React.ElementType> = {
  TrendingUp,
  PieChart,
  AlertTriangle,
  Award,
  Smartphone: Bot,
};

const INSIGHT_COLORS: Record<string, string> = {
  saving: "text-emerald-500",
  achievement: "text-amber-500",
  warning: "text-red-500",
  tip: "text-violet-500",
};

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");
  const [showDateFilter, setShowDateFilter] = useState(false);

  const handleApplyDates = () => {
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
  };

  const handleClearDates = () => {
    setStartDate("");
    setEndDate("");
    setAppliedStartDate("");
    setAppliedEndDate("");
  };

  const expenseParams = {
    period,
    ...(appliedStartDate && { startDate: appliedStartDate }),
    ...(appliedEndDate && { endDate: appliedEndDate }),
  };

  const { data: allTimeSummary, isLoading: isLoadingAllTime } = useGetSummary(
    { period: "monthly" },
    { query: { queryKey: getGetSummaryQueryKey({ period: "monthly" }) } }
  );

  const { data: periodSummary, isLoading: isLoadingPeriod } = useGetSummary(
    expenseParams,
    { query: { queryKey: getGetSummaryQueryKey(expenseParams) } }
  );

  const { data: chartData, isLoading: isLoadingCharts } = useGetChartData(
    { period },
    { query: { enabled: true, queryKey: getGetChartDataQueryKey({ period }) } }
  );

  const { data: breakdown, isLoading: isLoadingBreakdown } = useGetCategoryBreakdown(
    expenseParams,
    { query: { queryKey: getGetCategoryBreakdownQueryKey(expenseParams) } }
  );

  const { data: insights, isLoading: isLoadingInsights } = useGetAiInsights({
    query: { enabled: true, queryKey: getGetAiInsightsQueryKey() },
  });

  const txParams = { limit: 6 };
  const { data: transactions, isLoading: isLoadingTx } = useListTransactions(txParams, {
    query: { queryKey: getListTransactionsQueryKey(txParams) },
  });

  const isLoadingSummary = isLoadingAllTime || isLoadingPeriod;

  const kpis = [
    {
      label: "Total Balance",
      value: allTimeSummary?.totalBalance ?? 0,
      gradient: "kpi-gradient-violet",
      icon: Wallet,
      subtitle: "All-time net balance",
    },
    {
      label: "Total Income",
      value: allTimeSummary?.totalIncome ?? 0,
      gradient: "kpi-gradient-teal",
      icon: TrendingUp,
      subtitle: "All-time income",
    },
    {
      label: "Total Expenses",
      value: periodSummary?.totalExpenses ?? 0,
      change: periodSummary?.expenseChange,
      gradient: "kpi-gradient-rose",
      icon: TrendingDown,
      subtitle: appliedStartDate || appliedEndDate ? "Custom range" : `This ${period}`,
    },
    {
      label: "Savings Rate",
      value: periodSummary?.savingsRate ?? 0,
      isPercent: true,
      gradient: "kpi-gradient-amber",
      icon: Percent,
      subtitle: appliedStartDate || appliedEndDate ? "Custom range" : `This ${period}`,
    },
  ];

  const PIE_COLORS = ["#7c3aed", "#10b981", "#ef4444", "#f59e0b", "#06b6d4", "#ec4899", "#84cc16", "#f97316"];

  return (
    <Layout>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Financial Overview</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Track your money, grow your wealth.</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Period pills */}
            <div className="flex bg-muted rounded-xl p-1 gap-0.5">
              {(["daily", "weekly", "monthly"] as Period[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    period === p
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-xl"
              onClick={() => setShowDateFilter((v) => !v)}
            >
              <CalendarRange className="h-4 w-4" />
              <span className="hidden sm:inline">Date Range</span>
            </Button>
          </div>
        </div>

        {/* Date Range Filter */}
        {showDateFilter && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-end gap-3 p-4 bg-card border rounded-2xl shadow-sm"
          >
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">From date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-44 h-9 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">To date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-44 h-9 rounded-lg"
              />
            </div>
            <Button
              size="sm"
              className="rounded-lg"
              onClick={handleApplyDates}
              disabled={!startDate && !endDate}
            >
              Apply
            </Button>
            {(appliedStartDate || appliedEndDate) && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg text-muted-foreground"
                onClick={handleClearDates}
              >
                Clear
              </Button>
            )}
            {(appliedStartDate || appliedEndDate) && (
              <span className="text-xs text-primary font-medium mt-5">
                ✓ Expenses filtered: {appliedStartDate || "start"} → {appliedEndDate || "end"}
              </span>
            )}
          </motion.div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi, i) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
            >
              <div className={`${kpi.gradient} rounded-2xl p-5 text-white shadow-lg relative overflow-hidden`}>
                {/* background decoration */}
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
                <div className="absolute -bottom-6 -right-2 w-16 h-16 rounded-full bg-white/10" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-white/80 text-xs font-medium uppercase tracking-wider">{kpi.label}</p>
                    <div className="bg-white/20 rounded-lg p-1.5">
                      <kpi.icon className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  {isLoadingSummary ? (
                    <div className="h-8 w-28 bg-white/20 rounded animate-pulse" />
                  ) : (
                    <p className="text-2xl font-bold tracking-tight">
                      {kpi.isPercent ? `${kpi.value.toFixed(1)}%` : formatINR(kpi.value)}
                    </p>
                  )}
                  {!isLoadingSummary && (
                    <p className="text-xs text-white/70 mt-1.5">{(kpi as any).subtitle}</p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Bar Chart */}
          <Card className="lg:col-span-2 rounded-2xl border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-primary" />
                </div>
                Income vs Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingCharts ? (
                <Skeleton className="h-[260px] w-full rounded-xl" />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData?.barData || []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
                      <Tooltip
                        cursor={{ fill: "hsl(var(--muted))", opacity: 0.4, radius: 6 }}
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "12px", fontSize: "13px" }}
                        formatter={(val: number) => formatINR(val)}
                      />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pie Chart */}
          <Card className="rounded-2xl border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <PieChart className="h-4 w-4 text-primary" />
                </div>
                Spending by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingBreakdown ? (
                <Skeleton className="h-[260px] w-full rounded-xl" />
              ) : breakdown && breakdown.length > 0 ? (
                <div>
                  <div className="h-[160px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RPieChart>
                        <Pie
                          data={breakdown.slice(0, 6)}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={70}
                          dataKey="amount"
                          nameKey="category"
                          paddingAngle={3}
                        >
                          {breakdown.slice(0, 6).map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "10px", fontSize: "12px" }}
                          formatter={(val: number) => formatINR(val)}
                        />
                      </RPieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 mt-2">
                    {breakdown.slice(0, 4).map((item, i) => (
                      <div key={item.category} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-xs text-muted-foreground truncate max-w-[100px]">{item.category}</span>
                        </div>
                        <span className="text-xs font-semibold">{item.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
                  No expense data yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom row: Insights + Recent Transactions */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* AI Insights */}
          <Card className="rounded-2xl border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
                AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Agent Workflow Stepper */}
              <div className="grid grid-cols-4 gap-1 mb-5">
                {["Collect", "Process", "Analyze", "Recommend"].map((step, i) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.15 }}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="w-7 h-7 rounded-full kpi-gradient-violet flex items-center justify-center shadow">
                      <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                    </div>
                    <p className="text-[10px] text-muted-foreground text-center leading-tight">{step}</p>
                  </motion.div>
                ))}
              </div>

              {isLoadingInsights ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
                </div>
              ) : (
                <div className="space-y-2">
                  {insights?.slice(0, 3).map((insight) => {
                    const IconComp = INSIGHT_ICONS[insight.icon] || Lightbulb;
                    return (
                      <div key={insight.id} className="flex gap-2.5 p-3 rounded-xl bg-muted/50 border">
                        <IconComp className={`h-4 w-4 mt-0.5 shrink-0 ${INSIGHT_COLORS[insight.type] || "text-primary"}`} />
                        <div>
                          <p className="text-xs font-semibold leading-tight">{insight.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{insight.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card className="lg:col-span-2 rounded-2xl border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <TrendingDown className="h-4 w-4 text-primary" />
                  </div>
                  Recent Transactions
                </CardTitle>
                <Link href="/transactions">
                  <Button variant="ghost" size="sm" className="gap-1 text-xs text-primary rounded-lg">
                    View all <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingTx ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
                </div>
              ) : transactions?.data.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No transactions in this range</div>
              ) : (
                <div className="space-y-2">
                  {transactions?.data.map((tx, i) => (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === "income"
                            ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30"
                            : "bg-red-100 text-red-500 dark:bg-red-900/30"
                        }`}
                      >
                        {tx.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{tx.title}</p>
                        <p className="text-xs text-muted-foreground">{tx.category} · {tx.paymentMethod}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-semibold text-sm ${tx.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                          {tx.type === "income" ? "+" : "-"}{formatINR(tx.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
