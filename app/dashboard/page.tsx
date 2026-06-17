"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  TrendingUp, 
  FlaskConical, 
  CheckCircle2, 
  Activity, 
  ArrowUpRight, 
  Award,
  Plus,
  Sparkles,
  ArrowRight
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";
import { ExperimentWithVariants, DashboardStats } from "@/lib/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [experiments, setExperiments] = useState<ExperimentWithVariants[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, expRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/experiments")
        ]);
        
        const statsData = await statsRes.json();
        const expData = await expRes.json();
        
        if (statsData.success) setStats(statsData.data);
        if (expData.success) setExperiments(expData.data);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Find the best performing experiment
  const completedExperiments = experiments.filter(e => e.status === "completed" && e.improvement !== undefined);
  const bestPerforming = completedExperiments.reduce<ExperimentWithVariants | null>((best, current) => {
    if (!best) return current;
    return (current.improvement || 0) > (best.improvement || 0) ? current : best;
  }, null);

  // Prepare chart data (completed experiments chronological order)
  const chartData = [...completedExperiments]
    .reverse()
    .slice(-6)
    .map(e => ({
      name: e.name.length > 18 ? e.name.substring(0, 15) + "..." : e.name,
      Improvement: e.improvement || 0,
    }));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Experiment Dashboard</h1>
          <p className="text-muted-foreground">
            Track, analyze, and optimize your growth experiments.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/experiments?create=true"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/95 transition-all active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            New Experiment
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Total Experiments</span>
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <FlaskConical className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold tracking-tight">{stats?.total || 0}</span>
            <p className="mt-1 text-xs text-muted-foreground">Overall tests designed</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Active Experiments</span>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-500">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold tracking-tight">{stats?.active || 0}</span>
            <p className="mt-1 text-xs text-muted-foreground">Currently collecting data</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Completed Experiments</span>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold tracking-tight">{stats?.completed || 0}</span>
            <p className="mt-1 text-xs text-muted-foreground">Tests with definitive winner</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Avg. Improvement</span>
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.avgImprovement ? `+${stats.avgImprovement}%` : "0%"}
            </span>
            <p className="mt-1 text-xs text-muted-foreground">Average winner uplift</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Charts & Highlights */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Trend Chart */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Uplift Trend</h2>
              <p className="text-xs text-muted-foreground">Conversion uplift percentage for completed tests</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-indigo-500">
              Recent Completed
            </span>
          </div>
          <div className="h-72">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" fontSize={11} stroke="var(--muted-foreground)" />
                  <YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v) => `+${v}%`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "var(--color-background)", 
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem"
                    }} 
                    formatter={(value) => [`+${value}%`, "Uplift"]}
                  />
                  <Bar dataKey="Improvement" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No completed experiments to show trend data.
              </div>
            )}
          </div>
        </div>

        {/* Best Performing Card */}
        <div className="rounded-xl border border-border bg-indigo-500/5 p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-1/3 -translate-y-1/3 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl" />
          
          <div>
            <div className="flex items-center gap-2 text-indigo-500 font-semibold text-sm">
              <Award className="h-5 w-5" />
              <span>Best Performer</span>
            </div>
            {bestPerforming ? (
              <div className="mt-4 space-y-3">
                <h3 className="text-xl font-bold leading-snug">{bestPerforming.name}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  &ldquo;{bestPerforming.hypothesis}&rdquo;
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-500 capitalize">
                    {bestPerforming.type} Test
                  </span>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500 capitalize">
                    Winner: {bestPerforming.winner === "A" ? bestPerforming.variantA.name : bestPerforming.variantB.name}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-8 text-center text-sm text-muted-foreground">
                Add and complete experiments to see top performers.
              </div>
            )}
          </div>

          {bestPerforming && (
            <div className="mt-6 border-t border-indigo-500/10 pt-4 flex items-end justify-between">
              <div>
                <span className="text-2xl font-black text-indigo-500">+{bestPerforming.improvement}%</span>
                <p className="text-[10px] text-muted-foreground">Conversion Uplift</p>
              </div>
              <Link
                href={`/experiments?id=${bestPerforming.id}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
                title="View details"
              >
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent Experiments Table */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Recent Experiments</h2>
            <p className="text-xs text-muted-foreground">Your latest growth hypotheses and tests</p>
          </div>
          <Link
            href="/experiments"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            View all timeline
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-semibold uppercase text-muted-foreground">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Winner</th>
                <th className="py-3 px-4">Improvement</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {experiments.slice(0, 5).map((exp) => (
                <tr key={exp.id} className="hover:bg-muted/40 transition-colors group">
                  <td className="py-3.5 px-4 font-medium max-w-[200px] truncate">
                    {exp.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="rounded-full bg-secondary/80 px-2 py-0.5 text-xs font-medium capitalize">
                      {exp.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {exp.status === "completed" ? (
                      exp.winner ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                          🏆 Variant {exp.winner}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">No variant won</span>
                      )
                    ) : (
                      <span className="text-muted-foreground text-xs italic">Pending data</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-semibold">
                    {exp.status === "completed" && exp.improvement !== undefined ? (
                      <span className="text-indigo-500">+{exp.improvement}%</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                      exp.status === "active" 
                        ? "bg-amber-500/10 text-amber-500" 
                        : "bg-emerald-500/10 text-emerald-500"
                    }`}>
                      {exp.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href={`/experiments?id=${exp.id}`}
                      className="text-xs text-muted-foreground hover:text-foreground group-hover:translate-x-0.5 inline-flex items-center gap-0.5 transition-transform"
                    >
                      Analyze
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
              {experiments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                    No experiments found. Create one to get started!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
