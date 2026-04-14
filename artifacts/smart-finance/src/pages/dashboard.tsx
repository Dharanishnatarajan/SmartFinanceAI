import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  useGetSummary, 
  getGetSummaryQueryKey,
  useGetChartData,
  getGetChartDataQueryKey,
  useGetAiInsights,
  getGetAiInsightsQueryKey,
  useListTransactions,
  getListTransactionsQueryKey
} from "@workspace/api-client-react";
import { formatINR, formatDate } from "@/lib/format";
import { ArrowDownRight, ArrowUpRight, Wallet, Activity, TrendingUp, Lightbulb, CheckCircle2, Bot } from "lucide-react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function Dashboard() {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");

  const { data: summary, isLoading: isLoadingSummary } = useGetSummary(
    { period }, 
    { query: { enabled: true, queryKey: getGetSummaryQueryKey({ period }) } }
  );

  const { data: chartData, isLoading: isLoadingCharts } = useGetChartData(
    { period },
    { query: { enabled: true, queryKey: getGetChartDataQueryKey({ period }) } }
  );

  const { data: insights, isLoading: isLoadingInsights } = useGetAiInsights(
    { query: { enabled: true, queryKey: getGetAiInsightsQueryKey() } }
  );

  const { data: transactions, isLoading: isLoadingTx } = useListTransactions(
    { limit: 5 },
    { query: { enabled: true, queryKey: getListTransactionsQueryKey({ limit: 5 }) } }
  );

  return (
    <Layout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
            <p className="text-muted-foreground mt-1">Your financial pulse at a glance.</p>
          </div>
          <Tabs value={period} onValueChange={(v) => setPeriod(v as "daily"|"weekly"|"monthly")} className="w-[400px]">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard 
            title="Total Balance" 
            value={summary?.totalBalance} 
            change={summary?.balanceChange} 
            icon={Wallet} 
            isLoading={isLoadingSummary} 
          />
          <MetricCard 
            title="Total Income" 
            value={summary?.totalIncome} 
            change={summary?.incomeChange} 
            icon={ArrowUpRight} 
            isLoading={isLoadingSummary} 
            trend="up"
          />
          <MetricCard 
            title="Total Expenses" 
            value={summary?.totalExpenses} 
            change={summary?.expenseChange} 
            icon={ArrowDownRight} 
            isLoading={isLoadingSummary} 
            trend="down"
          />
          <MetricCard 
            title="Savings Rate" 
            value={summary?.savingsRate} 
            isPercentage
            icon={Activity} 
            isLoading={isLoadingSummary} 
          />
        </div>

        <div className="grid gap-6 md:grid-cols-7">
          {/* Main Chart */}
          <Card className="md:col-span-4 lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Income vs Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingCharts ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData?.barData || []} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={(val) => `₹${val/1000}k`} />
                      <Tooltip 
                        cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                        formatter={(val: number) => formatINR(val)}
                      />
                      <Legend iconType="circle" />
                      <Bar dataKey="income" name="Income" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Workflow Stepper */}
          <Card className="md:col-span-3 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                AI Intelligence
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-4">
                  {["Data Collection", "Processing", "Insight Generation", "Recommendation"].map((step, idx) => (
                    <motion.div 
                      key={step}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.2 }}
                      className="flex items-center gap-3"
                    >
                      <div className="bg-primary/20 p-1 rounded-full">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{step}</span>
                    </motion.div>
                  ))}
                </div>
                <div className="mt-6 pt-6 border-t">
                  <h4 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Latest Insights</h4>
                  {isLoadingInsights ? (
                    <div className="space-y-3">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {insights?.slice(0, 2).map((insight) => (
                        <div key={insight.id} className="bg-muted/50 p-3 rounded-lg border flex gap-3">
                          <Lightbulb className="h-5 w-5 text-amber-500 shrink-0" />
                          <div>
                            <p className="text-sm font-medium">{insight.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{insight.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingTx ? (
              <div className="space-y-4">
                {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {transactions?.data.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors border">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full ${tx.type === 'income' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                        {tx.type === 'income' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="font-medium">{tx.title}</p>
                        <p className="text-xs text-muted-foreground">{tx.category} • {tx.paymentMethod}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${tx.type === 'income' ? 'text-success' : 'text-foreground'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatINR(tx.amount)}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function MetricCard({ title, value, change, icon: Icon, isLoading, isPercentage, trend }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        {isLoading ? (
          <Skeleton className="h-8 w-24 mt-2" />
        ) : (
          <div className="flex items-baseline gap-2">
            <h2 className="text-3xl font-bold tracking-tight">
              {isPercentage ? `${value || 0}%` : formatINR(value || 0)}
            </h2>
          </div>
        )}
        {!isLoading && change !== undefined && (
          <p className={`text-xs mt-2 ${change >= 0 ? (trend === 'down' ? 'text-destructive' : 'text-success') : (trend === 'down' ? 'text-success' : 'text-destructive')}`}>
            {change > 0 ? "+" : ""}{change}% from last period
          </p>
        )}
      </CardContent>
    </Card>
  );
}
