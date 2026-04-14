import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { useCreateTransaction } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatINR, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Smartphone, RefreshCw, CheckCircle, ArrowUpRight, ArrowDownRight, Zap } from "lucide-react";

interface SimulatedTransaction {
  id: string;
  title: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  paymentMethod: string;
  date: string;
  upiId: string;
  status: "success" | "pending" | "failed";
}

const UPI_APPS = [
  { name: "Google Pay", color: "#4285F4", bgClass: "bg-blue-500" },
  { name: "PhonePe", color: "#5F259F", bgClass: "bg-purple-700" },
  { name: "Paytm", color: "#00BAF2", bgClass: "bg-sky-500" },
  { name: "BHIM UPI", color: "#FF6B00", bgClass: "bg-orange-500" },
];

const AUTO_TEMPLATES = [
  { title: "Swiggy Food Order", amount: 380, type: "expense", category: "Food & Dining", upiId: "swiggy@icici" },
  { title: "Zomato Delivery", amount: 520, type: "expense", category: "Food & Dining", upiId: "zomato@hdfc" },
  { title: "Ola Cab", amount: 245, type: "expense", category: "Travel", upiId: "ola@sbi" },
  { title: "Amazon Purchase", amount: 1299, type: "expense", category: "Shopping", upiId: "amazon@icici" },
  { title: "Netflix Bill", amount: 649, type: "expense", category: "Subscriptions", upiId: "netflix@axis" },
  { title: "Salary Credit", amount: 85000, type: "income", category: "Salary", upiId: "company@hdfcbank" },
  { title: "Freelance Payment", amount: 15000, type: "income", category: "Freelance", upiId: "client@kotak" },
  { title: "MSEB Electricity", amount: 1750, type: "expense", category: "Bills & Utilities", upiId: "mseb@gov" },
  { title: "BigBasket Grocery", amount: 2840, type: "expense", category: "Food & Dining", upiId: "bigbasket@rbl" },
  { title: "Gym Fee", amount: 2000, type: "expense", category: "Health", upiId: "gym@yesbank" },
];

function randomUpiId() {
  const names = ["raj", "priya", "vikram", "ananya", "arjun"];
  const banks = ["okaxis", "okicici", "oksbi", "okhdfcbank", "okkotak"];
  return `${names[Math.floor(Math.random() * names.length)]}@${banks[Math.floor(Math.random() * banks.length)]}`;
}

export default function UpiSimulator() {
  const [selectedApp, setSelectedApp] = useState(UPI_APPS[0]);
  const [simulatedHistory, setSimulatedHistory] = useState<SimulatedTransaction[]>([]);
  const [customTitle, setCustomTitle] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [customType, setCustomType] = useState<"income" | "expense">("expense");
  const [customCategory, setCustomCategory] = useState("Food & Dining");
  const [isProcessing, setIsProcessing] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateTransaction();

  const processTransaction = async (data: {
    title: string;
    amount: number;
    type: "income" | "expense";
    category: string;
    upiId: string;
  }) => {
    setIsProcessing(true);
    const pending: SimulatedTransaction = {
      id: Date.now().toString(),
      ...data,
      paymentMethod: "UPI",
      date: new Date().toISOString().split("T")[0],
      status: "pending",
    };
    setSimulatedHistory((prev) => [pending, ...prev]);

    // Simulate processing delay
    await new Promise((r) => setTimeout(r, 1500));

    createMutation.mutate({
      data: {
        title: data.title,
        amount: data.amount,
        type: data.type,
        category: data.category,
        date: pending.date,
        paymentMethod: "UPI",
        notes: `Auto-generated via ${selectedApp.name}. UPI ID: ${data.upiId}`,
      },
    }, {
      onSuccess: () => {
        setSimulatedHistory((prev) =>
          prev.map((t) => t.id === pending.id ? { ...t, status: "success" } : t)
        );
        toast({ title: `${selectedApp.name} transaction saved`, description: `${data.title} - ${formatINR(data.amount)}` });
        queryClient.invalidateQueries({ queryKey: ["listTransactions"] });
        queryClient.invalidateQueries({ queryKey: ["getSummary"] });
      },
      onError: () => {
        setSimulatedHistory((prev) =>
          prev.map((t) => t.id === pending.id ? { ...t, status: "failed" } : t)
        );
      },
    });

    setIsProcessing(false);
  };

  const handleTemplate = (template: typeof AUTO_TEMPLATES[number]) => {
    processTransaction({ ...template, upiId: template.upiId, type: template.type as "income" | "expense" });
  };

  const handleCustom = () => {
    if (!customTitle || !customAmount || !customCategory) {
      toast({ title: "Fill all fields", variant: "destructive" });
      return;
    }
    processTransaction({
      title: customTitle,
      amount: Number(customAmount),
      type: customType,
      category: customCategory,
      upiId: randomUpiId(),
    });
    setCustomTitle("");
    setCustomAmount("");
  };

  const CATEGORIES = [
    "Food & Dining", "Travel", "Shopping", "Entertainment", "Health",
    "Bills & Utilities", "Education", "Rent", "Subscriptions",
    "Salary", "Freelance", "Investment Returns",
  ];

  return (
    <Layout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">UPI Simulator</h1>
          <p className="text-muted-foreground mt-1">Simulate UPI and bank transactions that auto-classify into your dashboard.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* UPI App Selector & Controls */}
          <div className="space-y-4">
            {/* App selector */}
            <div className="bg-card border rounded-xl p-5">
              <p className="text-sm font-medium mb-3 text-muted-foreground">Select UPI App</p>
              <div className="grid grid-cols-2 gap-3">
                {UPI_APPS.map((app) => (
                  <button
                    key={app.name}
                    onClick={() => setSelectedApp(app)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      selectedApp.name === app.name
                        ? "border-primary bg-primary/5"
                        : "border-transparent bg-muted/30 hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${app.bgClass}`}>
                        <Smartphone className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-sm font-medium">{app.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Templates */}
            <div className="bg-card border rounded-xl p-5">
              <p className="text-sm font-medium mb-3 text-muted-foreground">Quick Transactions</p>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {AUTO_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    onClick={() => handleTemplate(tpl)}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/60 transition-colors text-left disabled:opacity-50"
                  >
                    <div>
                      <p className="text-sm font-medium">{tpl.title}</p>
                      <p className="text-xs text-muted-foreground">{tpl.category} · {tpl.upiId}</p>
                    </div>
                    <span className={`text-sm font-semibold ${tpl.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                      {tpl.type === "income" ? "+" : "-"}{formatINR(tpl.amount)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Transaction */}
            <div className="bg-card border rounded-xl p-5">
              <p className="text-sm font-medium mb-3 text-muted-foreground">Custom Transaction</p>
              <div className="space-y-3">
                <Input
                  placeholder="Transaction title"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Amount (₹)"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                  />
                  <Select value={customType} onValueChange={(v) => setCustomType(v as "income" | "expense")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Select value={customCategory} onValueChange={setCustomCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button className="w-full gap-2" onClick={handleCustom} disabled={isProcessing}>
                  <Zap className="h-4 w-4" />
                  Send via {selectedApp.name}
                </Button>
              </div>
            </div>
          </div>

          {/* Transaction History */}
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold">Transaction Feed</p>
              <Badge variant="secondary">{simulatedHistory.length} simulated</Badge>
            </div>

            {simulatedHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Smartphone className="h-12 w-12 text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm">No transactions yet.</p>
                <p className="text-muted-foreground text-xs mt-1">Use Quick Transactions or the custom form to simulate UPI payments.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                <AnimatePresence>
                  {simulatedHistory.map((tx) => (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/30"
                    >
                      <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${tx.type === "income" ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-500"}`}>
                        {tx.type === "income"
                          ? <ArrowDownRight className="h-4 w-4" />
                          : <ArrowUpRight className="h-4 w-4" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium truncate">{tx.title}</p>
                          <span className={`text-sm font-semibold flex-shrink-0 ${tx.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                            {tx.type === "income" ? "+" : "-"}{formatINR(tx.amount)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{tx.upiId} · {tx.category}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {tx.status === "pending" ? (
                            <span className="flex items-center gap-1 text-xs text-amber-600">
                              <RefreshCw className="h-3 w-3 animate-spin" /> Processing...
                            </span>
                          ) : tx.status === "success" ? (
                            <span className="flex items-center gap-1 text-xs text-emerald-600">
                              <CheckCircle className="h-3 w-3" /> Saved to dashboard
                            </span>
                          ) : (
                            <span className="text-xs text-destructive">Failed</span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
