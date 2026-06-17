"use client";

import { useEffect, useState } from "react";
import { 
  Sparkles, 
  Lightbulb, 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  Flame, 
  ThumbsUp, 
  BarChart3,
  HelpCircle,
  TrendingDown
} from "lucide-react";
import { ExperimentWithVariants } from "@/lib/types";

interface InsightCardProps {
  title: string;
  description: string;
  type: "positive" | "warning" | "info" | "success";
  metric?: string;
  metricLabel?: string;
}

function InsightCard({ title, description, type, metric, metricLabel }: InsightCardProps) {
  const icons = {
    positive: <TrendingUp className="h-5 w-5 text-indigo-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
    info: <Lightbulb className="h-5 w-5 text-blue-500" />,
    success: <Zap className="h-5 w-5 text-emerald-500" />
  };

  const bgClasses = {
    positive: "bg-indigo-500/5 border-indigo-500/10",
    warning: "bg-amber-500/5 border-amber-500/10",
    info: "bg-blue-500/5 border-blue-500/10",
    success: "bg-emerald-500/5 border-emerald-500/10"
  };

  const textClasses = {
    positive: "text-indigo-500",
    warning: "text-amber-500",
    info: "text-blue-500",
    success: "text-emerald-500"
  };

  return (
    <div className={`rounded-xl border p-6 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-start md:items-center transition-all ${bgClasses[type]}`}>
      <div className="flex gap-3 items-start min-w-0">
        <div className={`rounded-lg bg-card border border-border/40 p-2.5 flex-shrink-0`}>
          {icons[type]}
        </div>
        <div className="space-y-1">
          <h3 className="font-bold text-sm leading-snug">{title}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">{description}</p>
        </div>
      </div>
      
      {metric && (
        <div className="md:text-right flex-shrink-0 border-t border-border/40 md:border-t-0 pt-3 md:pt-0 w-full md:w-auto">
          <span className={`text-2xl font-black block leading-none ${textClasses[type]}`}>{metric}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wide block mt-1 font-semibold">{metricLabel}</span>
        </div>
      )}
    </div>
  );
}

export default function InsightsPage() {
  const [experiments, setExperiments] = useState<ExperimentWithVariants[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  const generateAiReport = async () => {
    setGeneratingAi(true);
    try {
      const res = await fetch("/api/ai/analyze-experiments");
      const data = await res.json();
      if (data.success) {
        setAiReport(data.report);
      } else {
        alert("Error generating AI report: " + data.error);
      }
    } catch (err) {
      console.error(err);
      alert("Network error occurred while generating AI report.");
    } finally {
      setGeneratingAi(false);
    }
  };


  useEffect(() => {
    async function fetchExperiments() {
      try {
        const res = await fetch("/api/experiments");
        const data = await res.json();
        if (data.success) {
          setExperiments(data.data);
        }
      } catch (error) {
        console.error("Error fetching experiments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchExperiments();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Filter completed experiments
  const completed = experiments.filter(e => e.status === "completed");

  // Logic: 1. Variant B overall performance
  let variantBWinRate = 0;
  let avgUpliftB = 0;
  const bWinners = completed.filter(e => e.winner === "B");
  const aWinners = completed.filter(e => e.winner === "A");
  
  if (completed.length > 0) {
    variantBWinRate = Math.round((bWinners.length / completed.length) * 100);
    const totalUpliftB = bWinners.reduce((sum, e) => sum + (e.improvement || 0), 0);
    avgUpliftB = bWinners.length > 0 ? Math.round((totalUpliftB / bWinners.length) * 10) / 10 : 0;
  }

  // Logic: 2. Group by type and find best/worst performing types
  const typeStats = completed.reduce((acc, e) => {
    if (!acc[e.type]) {
      acc[e.type] = { count: 0, totalImprovement: 0, wins: 0, totalImpressions: 0, totalConversions: 0 };
    }
    acc[e.type].count += 1;
    acc[e.type].totalImprovement += e.improvement || 0;
    if (e.winner) acc[e.type].wins += 1;
    
    // Sum impressions and conversions
    const imps = e.variantA.impressions + e.variantB.impressions;
    const convs = e.variantA.conversions + e.variantB.conversions;
    acc[e.type].totalImpressions += imps;
    acc[e.type].totalConversions += convs;

    return acc;
  }, {} as Record<string, { count: number; totalImprovement: number; wins: number; totalImpressions: number; totalConversions: number }>);

  // Map to list
  const typeAnalysis = Object.entries(typeStats).map(([type, stats]) => {
    const avgImprovement = stats.count > 0 ? stats.totalImprovement / stats.count : 0;
    const avgConversionRate = stats.totalImpressions > 0 ? (stats.totalConversions / stats.totalImpressions) * 100 : 0;
    return {
      type,
      avgImprovement: Math.round(avgImprovement * 10) / 10,
      avgConversionRate: Math.round(avgConversionRate * 100) / 100,
      count: stats.count
    };
  });

  // Sort type statistics
  const bestType = [...typeAnalysis].sort((a, b) => b.avgImprovement - a.avgImprovement)[0];
  const worstType = [...typeAnalysis].sort((a, b) => a.avgImprovement - b.avgImprovement)[0];

  // Logic: 3. High confidence rates
  const highConfidenceCount = completed.filter(e => e.confidence === "high").length;
  const highConfidenceRate = completed.length > 0 ? Math.round((highConfidenceCount / completed.length) * 100) : 0;

  // Render Insights
  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-indigo-500" />
          Automated Insights
        </h1>
        <p className="text-muted-foreground">
          Rule-based heuristics derived from your growth experimentation outcomes.
        </p>
      </div>

      {completed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center space-y-3 bg-card">
          <HelpCircle className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h3 className="text-lg font-bold">Awaiting Completed Data</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            We require completed experiments with established winners to calculate metrics and extract actionable insights.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Stats Panel */}
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex items-center gap-4">
              <div className="rounded-lg bg-indigo-500/10 p-3 text-indigo-500">
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <span className="text-2xl font-black block leading-none">{variantBWinRate}%</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mt-1 block">
                  Variant B Win Rate
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex items-center gap-4">
              <div className="rounded-lg bg-emerald-500/10 p-3 text-emerald-500">
                <ThumbsUp className="h-6 w-6" />
              </div>
              <div>
                <span className="text-2xl font-black block leading-none">+{avgUpliftB}%</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mt-1 block">
                  Avg. Variant B Uplift
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex items-center gap-4">
              <div className="rounded-lg bg-emerald-500/10 p-3 text-emerald-500">
                <BarChart3 className="h-6 w-6" />
              </div>
              <div>
                <span className="text-2xl font-black block leading-none">{highConfidenceRate}%</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mt-1 block">
                  High Confidence Rate
                </span>
              </div>
            </div>
          </div>

          {/* Insight Cards List */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold tracking-tight">Core Observations</h2>

            {/* Insight 1: Variant B Performance */}
            <InsightCard
              type={variantBWinRate >= 50 ? "success" : "warning"}
              title="Variant B (Test Variant) Performance Trend"
              description={
                variantBWinRate >= 50
                  ? `Variant B achieved a win rate of ${variantBWinRate}% across your tests. Formulating new variations (Test B) outperforms the control setup (Control A) in most circumstances. Continue testing bold ideas.`
                  : `Variant B only won ${variantBWinRate}% of experiments. Controls (Control A) are currently performing better or showing higher stability. Keep iterating on stronger test hypotheses.`
              }
              metric={`${variantBWinRate}%`}
              metricLabel="B WIN RATE"
            />

            {/* Insight 2: Best Type */}
            {bestType && (
              <InsightCard
                type="positive"
                title={`${bestType.type.toUpperCase()}-based experiments perform best`}
                description={`Experiments analyzing "${bestType.type}" yielded the highest average performance improvement. Double down on adjusting these variables as they seem to resonate most with users or drive higher conversion outcomes.`}
                metric={`+${bestType.avgImprovement}%`}
                metricLabel="AVG. UPLIFT"
              />
            )}

            {/* Insight 3: Worst Type */}
            {worstType && worstType.type !== bestType?.type && (
              <InsightCard
                type="warning"
                title={`${worstType.type.toUpperCase()} experiments have lower engagement`}
                description={`Tests targeting "${worstType.type}" yielded the lowest average conversion uplift. These components might have a lower overall impact on conversion decisions, or require more drastic alterations to yield noticeable performance differences.`}
                metric={`+${worstType.avgImprovement}%`}
                metricLabel="AVG. UPLIFT"
              />
            )}

            {/* Insight 4: High Confidence */}
            <InsightCard
              type={highConfidenceRate >= 50 ? "success" : "info"}
              title="Statistical Significance & Confidence Distribution"
              description={
                highConfidenceRate >= 50
                  ? `An impressive ${highConfidenceRate}% of completed experiments achieved high confidence (>15% conversion difference). Your variations are successfully creating definitive behavioral changes.`
                  : `Currently, only ${highConfidenceRate}% of tests achieve high confidence status. We suggest increasing test durations or verifying that variations differ significantly from controls.`
              }
              metric={`${highConfidenceRate}%`}
              metricLabel="SIGNIFICANT"
            />
          </div>

          {/* Additional Analysis Table */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm mt-8">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Performance by Experiment Type</h2>
              <p className="text-xs text-muted-foreground">Breakdown of metrics grouped by structural variables</p>
            </div>
            
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase text-muted-foreground">
                    <th className="py-3 px-4">Test Category</th>
                    <th className="py-3 px-4">Experiments Count</th>
                    <th className="py-3 px-4">Average Conversion Rate</th>
                    <th className="py-3 px-4 text-right">Average Uplift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {typeAnalysis.map((item) => (
                    <tr key={item.type} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3.5 px-4 font-semibold capitalize">
                        {item.type} Test
                      </td>
                      <td className="py-3.5 px-4">
                        {item.count}
                      </td>
                      <td className="py-3.5 px-4 font-medium">
                        {item.avgConversionRate}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-indigo-500">
                        +{item.avgImprovement}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* NVIDIA AI Growth Copilot Audit Report */}
          <div className="rounded-xl border border-border bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-6 shadow-sm mt-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-500 animate-pulse" />
                  NVIDIA AI Growth Copilot
                </h2>
                <p className="text-xs text-muted-foreground">
                  Analyze all experiments using Llama 3.1 70B to generate a strategic marketing audit.
                </p>
              </div>
              <button
                onClick={generateAiReport}
                disabled={generatingAi}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-500 text-white px-4 py-2 text-xs font-semibold shadow-sm hover:bg-indigo-600 transition-all disabled:opacity-50 animate-pulse"
              >
                {generatingAi ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Analyzing data...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate AI Strategic Audit
                  </>
                )}
              </button>
            </div>

            {aiReport && (
              <div className="border-t border-border/60 pt-4 mt-2">
                <div className="rounded-lg bg-card border border-border/40 p-5 text-sm text-foreground space-y-4 overflow-y-auto max-h-[500px] prose dark:prose-invert max-w-none">
                  <div className="space-y-4 leading-relaxed text-xs sm:text-sm">
                    {aiReport.split("\n").map((line, idx) => {
                      if (line.startsWith("### ")) {
                        return <h4 key={idx} className="text-sm font-bold text-foreground mt-4 mb-2">{line.replace("### ", "")}</h4>;
                      }
                      if (line.startsWith("## ")) {
                        return <h3 key={idx} className="text-base font-bold text-indigo-500 mt-6 mb-3">{line.replace("## ", "")}</h3>;
                      }
                      if (line.startsWith("# ")) {
                        return <h2 key={idx} className="text-lg font-extrabold text-foreground mt-8 mb-4">{line.replace("# ", "")}</h2>;
                      }
                      if (line.startsWith("- ") || line.startsWith("* ")) {
                        return <div key={idx} className="pl-4 py-1 flex items-start gap-2 text-muted-foreground"><span className="text-indigo-500">•</span><span>{line.substring(2)}</span></div>;
                      }
                      if (line.trim() === "") {
                        return null;
                      }
                      return <p key={idx} className="text-muted-foreground">{line}</p>;
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
