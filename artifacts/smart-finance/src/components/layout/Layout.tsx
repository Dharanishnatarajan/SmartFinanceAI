import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Receipt,
  Tags,
  Bot,
  LogOut,
  Menu,
  Bell,
  Settings,
  User,
  Moon,
  Sun,
  ChevronDown,
  TrendingUp,
  PieChart,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/chatbot", label: "AI Assistant", icon: Bot },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(() => {
    return document.documentElement.classList.contains("dark");
  });

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const handleLogout = () => {
    localStorage.removeItem("auth");
    setLocation("/login");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 shadow-sm">
        <div className="flex h-16 items-center gap-4 px-4 md:px-6">
          {/* Logo */}
          <Link href="/dashboard">
            <div className="flex items-center gap-2.5 cursor-pointer shrink-0">
              <div className="w-8 h-8 rounded-lg kpi-gradient-violet flex items-center justify-center shadow-md">
                <TrendingUp className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-lg tracking-tight hidden sm:block">
                Smart<span className="text-primary">Finance</span>
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 ml-4 flex-1">
            {NAV_ITEMS.map((item) => {
              const isActive = location === item.href || location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-2 ml-auto">
            {/* Reports quick link */}
            <Button
              variant="outline"
              size="sm"
              className="hidden lg:flex items-center gap-1.5 text-xs font-medium border-primary/30 text-primary hover:bg-primary/5"
              onClick={() => {
                // Export as CSV logic is in transactions page
                setLocation("/transactions");
              }}
            >
              <PieChart className="h-3.5 w-3.5" />
              Reports
            </Button>

            {/* Dark mode toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg"
              onClick={toggleDark}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg relative">
                  <Bell className="h-4 w-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full ring-2 ring-card" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <div className="px-3 py-2 border-b">
                  <p className="font-semibold text-sm">Notifications</p>
                </div>
                <div className="px-3 py-3 space-y-3">
                  <div className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">Savings goal on track</p>
                      <p className="text-xs text-muted-foreground mt-0.5">You have saved 58.6% of income this month</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-destructive mt-1.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">High food spending</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Food & Dining is your top expense category</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">Salary received</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Monthly salary of ₹85,000 credited</p>
                    </div>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 gap-2 rounded-lg pl-2 pr-3">
                  <div className="w-6 h-6 rounded-full kpi-gradient-violet flex items-center justify-center text-white text-xs font-bold">
                    D
                  </div>
                  <span className="text-sm font-medium hidden sm:block">Demo User</span>
                  <ChevronDown className="h-3 w-3 text-muted-foreground hidden sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-3 py-2 border-b">
                  <p className="font-semibold text-sm">Demo User</p>
                  <p className="text-xs text-muted-foreground">demo@finance.ai</p>
                </div>
                <DropdownMenuItem className="gap-2 cursor-pointer" onClick={() => setLocation("/categories")}>
                  <Tags className="h-4 w-4" />
                  Manage Categories
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2 cursor-pointer" onClick={() => setLocation("/chatbot")}>
                  <Bot className="h-4 w-4" />
                  AI Insights
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2 cursor-pointer" onClick={toggleDark}>
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  {dark ? "Light Mode" : "Dark Mode"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2 text-destructive cursor-pointer focus:text-destructive" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile hamburger */}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 flex flex-col">
                <div className="px-4 py-5 border-b">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg kpi-gradient-violet flex items-center justify-center shadow-md">
                      <TrendingUp className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-bold text-lg">SmartFinance</span>
                  </div>
                </div>
                <nav className="flex-1 px-3 py-4 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const isActive = location === item.href;
                    return (
                      <Link key={item.href} href={item.href}>
                        <div
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          }`}
                          onClick={() => setOpen(false)}
                        >
                          <item.icon className="h-5 w-5" />
                          <span className="font-medium">{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </nav>
                <div className="p-4 border-t space-y-1">
                  <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground" onClick={toggleDark}>
                    {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    {dark ? "Light Mode" : "Dark Mode"}
                  </Button>
                  <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-destructive hover:text-destructive" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
