"use client";

import { useEffect, useState, useTransition, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  Copy, 
  Download, 
  CheckCircle2, 
  Activity, 
  Calendar, 
  HelpCircle,
  TrendingUp,
  Percent,
  Check,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Award,
  AlertCircle
} from "lucide-react";
import { ExperimentWithVariants, Variant } from "@/lib/types";

function ExperimentsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [experiments, setExperiments] = useState<ExperimentWithVariants[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  
  // Modals & form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isEditingMetrics, setIsEditingMetrics] = useState(false);
  
  // Create experiment form state
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"hook" | "thumbnail" | "caption" | "audience" | "custom">("hook");
  const [newHypothesis, setNewHypothesis] = useState("");
  const [newStatus, setNewStatus] = useState<"active" | "completed">("active");
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [newNotes, setNewNotes] = useState("");
  const [variantAName, setVariantAName] = useState("Control - Variant A");
  const [variantBName, setVariantBName] = useState("Test - Variant B");
  const [variantAImpressions, setVariantAImpressions] = useState("0");
  const [variantAClicks, setVariantAClicks] = useState("0");
  const [variantAConversions, setVariantAConversions] = useState("0");
  const [variantASpend, setVariantASpend] = useState("0");
  const [variantBImpressions, setVariantBImpressions] = useState("0");
  const [variantBClicks, setVariantBClicks] = useState("0");
  const [variantBConversions, setVariantBConversions] = useState("0");
  const [variantBSpend, setVariantBSpend] = useState("0");
  const [isGeneratingVariants, setIsGeneratingVariants] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{ variantA: string; variantB: string }[]>([]);

  // Edit metrics form state
  const [editImpressionsA, setEditImpressionsA] = useState("0");
  const [editClicksA, setEditClicksA] = useState("0");
  const [editConversionsA, setEditConversionsA] = useState("0");
  const [editSpendA, setEditSpendA] = useState("0");
  const [editImpressionsB, setEditImpressionsB] = useState("0");
  const [editClicksB, setEditClicksB] = useState("0");
  const [editConversionsB, setEditConversionsB] = useState("0");
  const [editSpendB, setEditSpendB] = useState("0");

  // Fetch experiments
  const fetchExperiments = async (selectIdAfterFetch?: number) => {
    try {
      const res = await fetch("/api/experiments");
      const data = await res.json();
      if (data.success) {
        setExperiments(data.data);
        if (data.data.length > 0) {
          if (selectIdAfterFetch) {
            setSelectedId(selectIdAfterFetch);
          } else {
            // Check query param first
            const queryId = searchParams.get("id");
            if (queryId) {
              setSelectedId(Number(queryId));
            } else if (!selectedId) {
              setSelectedId(data.data[0].id);
            }
          }
        }
      }
    } catch (error) {
      console.error("Error fetching experiments:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExperiments();
    
    // Check if redirect wants to create
    if (searchParams.get("create") === "true") {
      setShowCreateModal(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!showCreateModal) {
      setAiSuggestions([]);
    }
  }, [showCreateModal]);

  // Handle selected experiment changed
  const selectedExp = experiments.find(e => e.id === selectedId);

  useEffect(() => {
    if (selectedExp) {
      setEditImpressionsA(selectedExp.variantA.impressions.toString());
      setEditClicksA(selectedExp.variantA.clicks.toString());
      setEditConversionsA(selectedExp.variantA.conversions.toString());
      setEditSpendA((selectedExp.variantA.spend ?? 0).toString());
      setEditImpressionsB(selectedExp.variantB.impressions.toString());
      setEditClicksB(selectedExp.variantB.clicks.toString());
      setEditConversionsB(selectedExp.variantB.conversions.toString());
      setEditSpendB((selectedExp.variantB.spend ?? 0).toString());
    }
  }, [selectedId, selectedExp]);

  // Filtering
  const filteredExperiments = experiments.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || 
                          e.hypothesis.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || e.status === statusFilter;
    const matchesType = typeFilter === "all" || e.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  // Calculate stats for current selected experiment
  const getSelectedExpMetrics = () => {
    if (!selectedExp) return null;
    
    const vA = selectedExp.variantA;
    const vB = selectedExp.variantB;

    const ctrA = vA.impressions > 0 ? (vA.clicks / vA.impressions) * 100 : 0;
    const ctrB = vB.impressions > 0 ? (vB.clicks / vB.impressions) * 100 : 0;

    const crA = vA.clicks > 0 
      ? (vA.conversions / vA.clicks) * 100 
      : (vA.impressions > 0 ? (vA.conversions / vA.impressions) * 100 : 0);

    const crB = vB.clicks > 0 
      ? (vB.conversions / vB.clicks) * 100 
      : (vB.impressions > 0 ? (vB.conversions / vB.impressions) * 100 : 0);

    const ctrDiff = ctrB - ctrA;
    const crDiff = crB - crA;

    // CPC & CPA
    const cpcA = vA.clicks > 0 ? (vA.spend ?? 0) / vA.clicks : 0;
    const cpcB = vB.clicks > 0 ? (vB.spend ?? 0) / vB.clicks : 0;

    const cpaA = vA.conversions > 0 ? (vA.spend ?? 0) / vA.conversions : 0;
    const cpaB = vB.conversions > 0 ? (vB.spend ?? 0) / vB.conversions : 0;

    return {
      ctrA: Math.round(ctrA * 100) / 100,
      ctrB: Math.round(ctrB * 100) / 100,
      crA: Math.round(crA * 100) / 100,
      crB: Math.round(crB * 100) / 100,
      ctrDiff: Math.round(ctrDiff * 100) / 100,
      crDiff: Math.round(crDiff * 100) / 100,
      cpcA: Math.round(cpcA * 100) / 100,
      cpcB: Math.round(cpcB * 100) / 100,
      cpaA: Math.round(cpaA * 100) / 100,
      cpaB: Math.round(cpaB * 100) / 100
    };
  };

  const metrics = getSelectedExpMetrics();

  const handleAiGenerateVariants = async () => {
    if (!newName || !newHypothesis) return;
    setIsGeneratingVariants(true);
    try {
      const res = await fetch("/api/ai/generate-variants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: newType, name: newName, hypothesis: newHypothesis })
      });
      const data = await res.json();
      if (data.success) {
        setAiSuggestions(data.suggestions);
      } else {
        alert("AI Generation failed: " + data.error);
      }
    } catch (err) {
      console.error(err);
      alert("Network error occurred during AI variant suggestion generation.");
    } finally {
      setIsGeneratingVariants(false);
    }
  };

  // Create Experiment
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newHypothesis || !newStartDate) return;

    try {
       const payload = {
        name: newName,
        type: newType,
        hypothesis: newHypothesis,
        status: newStatus,
        startDate: newStartDate,
        notes: newNotes || undefined,
        variantA: {
          name: variantAName,
          impressions: Number(variantAImpressions) || 0,
          clicks: Number(variantAClicks) || 0,
          conversions: Number(variantAConversions) || 0,
          spend: Number(variantASpend) || 0
        },
        variantB: {
          name: variantBName,
          impressions: Number(variantBImpressions) || 0,
          clicks: Number(variantBClicks) || 0,
          conversions: Number(variantBConversions) || 0,
          spend: Number(variantBSpend) || 0
        }
      };

      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        // Reset fields
        setNewName("");
        setNewHypothesis("");
        setNewNotes("");
        setVariantAName("Control - Variant A");
        setVariantBName("Test - Variant B");
        setVariantAImpressions("0");
        setVariantAClicks("0");
        setVariantAConversions("0");
        setVariantASpend("0");
        setVariantBImpressions("0");
        setVariantBClicks("0");
        setVariantBConversions("0");
        setVariantBSpend("0");
        
        // Refresh & select the new experiment
        fetchExperiments(data.data.id);
      }
    } catch (error) {
      console.error("Error creating experiment:", error);
    }
  };

  // Duplicate Experiment
  const handleDuplicate = async () => {
    if (!selectedExp) return;
    try {
      const payload = {
        name: `${selectedExp.name} (Copy)`,
        type: selectedExp.type,
        hypothesis: selectedExp.hypothesis,
        status: "active", // Always duplicate as active
        startDate: new Date().toISOString().split("T")[0],
        notes: selectedExp.notes,
        variantA: {
          name: selectedExp.variantA.name,
          impressions: selectedExp.variantA.impressions,
          clicks: selectedExp.variantA.clicks,
          conversions: selectedExp.variantA.conversions,
          spend: selectedExp.variantA.spend ?? 0
        },
        variantB: {
          name: selectedExp.variantB.name,
          impressions: selectedExp.variantB.impressions,
          clicks: selectedExp.variantB.clicks,
          conversions: selectedExp.variantB.conversions,
          spend: selectedExp.variantB.spend ?? 0
        }
      };

      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        fetchExperiments(data.data.id);
      }
    } catch (error) {
      console.error("Error duplicating experiment:", error);
    }
  };

  // Save Variant metrics changes
  const handleSaveMetrics = async () => {
    if (!selectedExp) return;
    try {
      const payload = {
        variantA: {
          impressions: Number(editImpressionsA) || 0,
          clicks: Number(editClicksA) || 0,
          conversions: Number(editConversionsA) || 0,
          spend: Number(editSpendA) || 0
        },
        variantB: {
          impressions: Number(editImpressionsB) || 0,
          clicks: Number(editClicksB) || 0,
          conversions: Number(editConversionsB) || 0,
          spend: Number(editSpendB) || 0
        }
      };

      const res = await fetch(`/api/experiments/${selectedExp.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setIsEditingMetrics(false);
        fetchExperiments(selectedExp.id);
      }
    } catch (error) {
      console.error("Error updating metrics:", error);
    }
  };

  // Toggle experiment status (Active/Completed)
  const toggleStatus = async () => {
    if (!selectedExp) return;
    try {
      const nextStatus = selectedExp.status === "active" ? "completed" : "active";
      const res = await fetch(`/api/experiments/${selectedExp.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        fetchExperiments(selectedExp.id);
      }
    } catch (error) {
      console.error("Error toggling status:", error);
    }
  };

  // Delete Experiment
  const handleDelete = async () => {
    if (!selectedExp) return;
    if (!confirm(`Are you sure you want to delete "${selectedExp.name}"?`)) return;
    
    try {
      const res = await fetch(`/api/experiments/${selectedExp.id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        setSelectedId(null);
        fetchExperiments();
      }
    } catch (error) {
      console.error("Error deleting experiment:", error);
    }
  };

  // Export selected / all experiments to CSV
  const handleExportCSV = () => {
    if (experiments.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Name,Type,Status,Hypothesis,Winner,Improvement %,Confidence,Start Date,Variant A Name,Variant A Impressions,Variant A Clicks,Variant A Conversions,Variant B Name,Variant B Impressions,Variant B Clicks,Variant B Conversions\n";

    const rows = selectedExp ? [selectedExp] : experiments;

    rows.forEach(exp => {
      const row = [
        exp.id,
        `"${exp.name.replace(/"/g, '""')}"`,
        exp.type,
        exp.status,
        `"${exp.hypothesis.replace(/"/g, '""')}"`,
        exp.winner || "None",
        exp.improvement !== undefined ? `${exp.improvement}%` : "-",
        exp.confidence || "low",
        exp.startDate,
        `"${exp.variantA.name.replace(/"/g, '""')}"`,
        exp.variantA.impressions,
        exp.variantA.clicks,
        exp.variantA.conversions,
        `"${exp.variantB.name.replace(/"/g, '""')}"`,
        exp.variantB.impressions,
        exp.variantB.clicks,
        exp.variantB.conversions
      ];
      csvContent += row.join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", selectedExp ? `experiment_${selectedExp.id}.csv` : "all_experiments.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      {/* LEFT SIDE: Experiment Timeline (4 cols or 5 cols) */}
      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Timeline</h1>
            <p className="text-xs text-muted-foreground">Manage and filter experiments</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/95 transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        {/* Search and Filters */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search experiments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none focus:border-primary"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none focus:border-primary"
              >
                <option value="all">All Types</option>
                <option value="hook">Hook Test</option>
                <option value="thumbnail">Thumbnail Test</option>
                <option value="caption">Caption Test</option>
                <option value="audience">Audience Test</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
        </div>

        {/* Timeline List */}
        <div className="rounded-xl border border-border bg-card divide-y divide-border/60 max-h-[60vh] overflow-y-auto shadow-sm">
          {loading ? (
            <div className="flex py-12 justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>
          ) : filteredExperiments.length > 0 ? (
            filteredExperiments.map((exp) => (
              <div
                key={exp.id}
                onClick={() => {
                  setSelectedId(exp.id);
                  setIsEditingMetrics(false);
                }}
                className={`p-4 cursor-pointer transition-colors flex items-center justify-between ${
                  selectedId === exp.id ? "bg-muted/60" : "hover:bg-muted/20"
                }`}
              >
                <div className="space-y-1 pr-4 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${exp.status === "active" ? "bg-amber-500" : "bg-emerald-500"}`} />
                    <h4 className="font-semibold text-sm truncate">{exp.name}</h4>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{exp.hypothesis}</p>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="capitalize">{exp.type} Test</span>
                    <span>•</span>
                    <span>{exp.startDate}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  {exp.status === "completed" && exp.improvement !== undefined ? (
                    <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-bold text-indigo-500">
                      +{exp.improvement}%
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
                      Active
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No experiments found.
            </div>
          )}
        </div>
        
        {experiments.length > 0 && (
          <button
            onClick={handleExportCSV}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Export All to CSV
          </button>
        )}
      </div>

      {/* RIGHT SIDE: Detailed Analysis (7 cols or 7 cols) */}
      <div className="lg:col-span-7">
        {selectedExp ? (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="rounded-full bg-secondary/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-muted-foreground">
                      {selectedExp.type} Test
                    </span>
                    <button
                      onClick={toggleStatus}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all ${
                        selectedExp.status === "active" 
                          ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20" 
                          : "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                      }`}
                      title="Click to toggle status"
                    >
                      {selectedExp.status === "active" ? (
                        <>
                          <Activity className="h-3 w-3" />
                          Active
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </>
                      )}
                    </button>
                  </div>
                  <h2 className="text-xl font-bold leading-snug">{selectedExp.name}</h2>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <button
                    onClick={handleDuplicate}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    title="Duplicate Experiment"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleExportCSV}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    title="Export Selected to CSV"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleDelete}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-destructive hover:bg-destructive/10 transition-colors"
                    title="Delete Experiment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Hypothesis & Notes */}
              <div className="border-t border-border/60 pt-4 space-y-3">
                <div>
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Hypothesis</span>
                  <p className="text-sm font-medium italic text-foreground mt-0.5">
                    &ldquo;{selectedExp.hypothesis}&rdquo;
                  </p>
                </div>
                {selectedExp.notes && (
                  <div>
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Notes</span>
                    <p className="text-xs text-muted-foreground mt-0.5">{selectedExp.notes}</p>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Started: {selectedExp.startDate}</span>
                </div>
              </div>
            </div>

            {/* Winner Badge Selection (Feature 4) */}
            <div className="rounded-xl border border-border bg-indigo-500/5 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="h-4 w-4" />
                  Performance Result
                </span>
                
                {selectedExp.status === "completed" ? (
                  selectedExp.winner ? (
                    <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold ${
                      selectedExp.confidence === "high" 
                        ? "bg-emerald-500/10 text-emerald-500" 
                        : selectedExp.confidence === "medium" 
                        ? "bg-amber-500/10 text-amber-500" 
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {selectedExp.confidenceScore ? `${selectedExp.confidenceScore}%` : selectedExp.confidence} confidence
                    </span>
                  ) : null
                ) : (
                  <span className="rounded bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-500">
                    Collecting Data {selectedExp.confidenceScore ? `(${selectedExp.confidenceScore}%)` : ""}
                  </span>
                )}
              </div>

              {selectedExp.winner ? (
                <div className="space-y-4">
                  <div className="text-xl font-bold flex items-center gap-2">
                    <span>🏆</span>
                    <span>
                      {selectedExp.winner === "A" ? selectedExp.variantA.name : selectedExp.variantB.name} Wins
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-indigo-500/10">
                    <div>
                      <span className="text-[10px] text-muted-foreground uppercase block">Conversion Rate Advantage</span>
                      <span className="text-lg font-bold text-indigo-500">
                        {metrics && metrics.crDiff > 0 ? `+${metrics.crDiff}%` : metrics ? `${metrics.crDiff}%` : "-"}
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        ({selectedExp.winner === "A" ? "A higher than B" : "B higher than A"})
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-muted-foreground uppercase block">CTR Advantage</span>
                      <span className="text-lg font-bold text-indigo-500">
                        {metrics && metrics.ctrDiff > 0 ? `+${metrics.ctrDiff}%` : metrics ? `${metrics.ctrDiff}%` : "-"}
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        ({metrics && metrics.ctrDiff > 0 ? "B clicks higher" : "A clicks higher"})
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 bg-indigo-500/10 p-2.5 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-indigo-500 flex-shrink-0" />
                    <span>
                      {selectedExp.confidence === "high" 
                        ? "High confidence: The performance uplift is highly significant and recommended for production deployment."
                        : selectedExp.confidence === "medium"
                        ? "Medium confidence: Good performance difference detected. Safe to implement, though margins are moderate."
                        : "Low confidence: Difference is below 5%. We recommend running the test longer or tweaking variant elements."}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-lg font-bold flex items-center gap-2 text-muted-foreground">
                    <span>⚖️</span>
                    <span>No Significant Winner Yet</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    The difference in conversion rate is currently not statistically significant. Continue running the experiment to collect more audience interactions.
                  </p>
                </div>
              )}
            </div>

            {/* Metrics Breakdown (Feature 1) */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  Performance Comparison
                </span>
                
                <button
                  onClick={async () => {
                    if (isEditingMetrics) {
                      await handleSaveMetrics();
                    } else {
                      setIsEditingMetrics(true);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-sm"
                >
                  {isEditingMetrics ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Save Metrics
                    </>
                  ) : (
                    "Update Metrics"
                  )}
                </button>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {/* Variant A Card */}
                <div className={`rounded-xl border p-5 space-y-4 transition-all ${
                  selectedExp.winner === "A" ? "border-emerald-500 bg-emerald-500/5" : "border-border"
                }`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">Variant A (Control)</span>
                      <h4 className="font-bold text-sm mt-1">{selectedExp.variantA.name}</h4>
                    </div>
                    {selectedExp.winner === "A" && <span className="text-lg">🏆</span>}
                  </div>

                  {isEditingMetrics ? (
                    <div className="space-y-3 pt-2">
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Impressions</label>
                        <input
                          type="number"
                          value={editImpressionsA}
                          onChange={(e) => setEditImpressionsA(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Clicks</label>
                        <input
                          type="number"
                          value={editClicksA}
                          onChange={(e) => setEditClicksA(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Conversions</label>
                        <input
                          type="number"
                          value={editConversionsA}
                          onChange={(e) => setEditConversionsA(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Spend ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editSpendA}
                          onChange={(e) => setEditSpendA(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Metric Numbers */}
                      <div className="grid grid-cols-4 gap-2 text-center border-y border-border/40 py-3">
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Imps</span>
                          <span className="font-bold text-xs">{selectedExp.variantA.impressions.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Clicks</span>
                          <span className="font-bold text-xs">{selectedExp.variantA.clicks.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Convs</span>
                          <span className="font-bold text-xs">{selectedExp.variantA.conversions.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Spend</span>
                          <span className="font-bold text-xs">${(selectedExp.variantA.spend ?? 0).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Calculations */}
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>CTR</span>
                            <span>{metrics?.ctrA}%</span>
                          </div>
                          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                            <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(metrics?.ctrA || 0, 100)}%` }} />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>Conversion Rate</span>
                            <span>{metrics?.crA}%</span>
                          </div>
                          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${Math.min(metrics?.crA || 0, 100)}%` }} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/40 text-[10px] font-semibold text-muted-foreground">
                          <div>
                            <span>CPC</span>
                            <div className="text-xs font-bold text-foreground mt-0.5">
                              ${metrics?.cpcA !== undefined && metrics.cpcA !== null ? metrics.cpcA.toFixed(2) : "0.00"}
                            </div>
                          </div>
                          <div>
                            <span>CPA</span>
                            <div className="text-xs font-bold text-foreground mt-0.5">
                              ${metrics?.cpaA !== undefined && metrics.cpaA !== null ? metrics.cpaA.toFixed(2) : "0.00"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Variant B Card */}
                <div className={`rounded-xl border p-5 space-y-4 transition-all ${
                  selectedExp.winner === "B" ? "border-emerald-500 bg-emerald-500/5" : "border-border"
                }`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-500">Variant B (Test)</span>
                      <h4 className="font-bold text-sm mt-1">{selectedExp.variantB.name}</h4>
                    </div>
                    {selectedExp.winner === "B" && <span className="text-lg">🏆</span>}
                  </div>

                  {isEditingMetrics ? (
                    <div className="space-y-3 pt-2">
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Impressions</label>
                        <input
                          type="number"
                          value={editImpressionsB}
                          onChange={(e) => setEditImpressionsB(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Clicks</label>
                        <input
                          type="number"
                          value={editClicksB}
                          onChange={(e) => setEditClicksB(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Conversions</label>
                        <input
                          type="number"
                          value={editConversionsB}
                          onChange={(e) => setEditConversionsB(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase">Spend ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editSpendB}
                          onChange={(e) => setEditSpendB(e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Metric Numbers */}
                      <div className="grid grid-cols-4 gap-2 text-center border-y border-border/40 py-3">
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Imps</span>
                          <span className="font-bold text-xs">{selectedExp.variantB.impressions.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Clicks</span>
                          <span className="font-bold text-xs">{selectedExp.variantB.clicks.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Convs</span>
                          <span className="font-bold text-xs">{selectedExp.variantB.conversions.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block text-ellipsis overflow-hidden">Spend</span>
                          <span className="font-bold text-xs">${(selectedExp.variantB.spend ?? 0).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Calculations */}
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>CTR</span>
                            <span>{metrics?.ctrB}%</span>
                          </div>
                          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                            <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(metrics?.ctrB || 0, 100)}%` }} />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>Conversion Rate</span>
                            <span>{metrics?.crB}%</span>
                          </div>
                          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${Math.min(metrics?.crB || 0, 100)}%` }} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/40 text-[10px] font-semibold text-muted-foreground">
                          <div>
                            <span>CPC</span>
                            <div className="text-xs font-bold text-foreground mt-0.5">
                              ${metrics?.cpcB !== undefined && metrics.cpcB !== null ? metrics.cpcB.toFixed(2) : "0.00"}
                            </div>
                          </div>
                          <div>
                            <span>CPA</span>
                            <div className="text-xs font-bold text-foreground mt-0.5">
                              ${metrics?.cpaB !== undefined && metrics.cpaB !== null ? metrics.cpaB.toFixed(2) : "0.00"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-12 text-center space-y-3">
            <HelpCircle className="mx-auto h-10 w-10 text-muted-foreground/60" />
            <h3 className="text-lg font-bold">No Experiment Selected</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Select an experiment from the timeline list to analyze its metrics, variants, and performance winner.
            </p>
          </div>
        )}
      </div>

      {/* Create Experiment Modal (Feature 5) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-6 shadow-lg space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="text-lg font-bold">New Performance A/B Test</h3>
                <p className="text-xs text-muted-foreground">Define your hypothesis, target variations, and metrics</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-5 w-5 rotate-45" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-6">
              {/* Form fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold block mb-1">Experiment Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Q2 Lead Gen Hook Test"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Test Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="hook">Hook variation</option>
                    <option value="thumbnail">Thumbnail variation</option>
                    <option value="caption">Caption/Ad Copy variation</option>
                    <option value="audience">Audience Targeting segment</option>
                    <option value="custom">Custom Test</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold block mb-1">Core Hypothesis</label>
                  <input
                    type="text"
                    required
                    placeholder="If we [change variation], then [expected outcome] because [marketing rationale]"
                    value={newHypothesis}
                    onChange={(e) => setNewHypothesis(e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-between items-center bg-indigo-500/5 p-3 rounded-lg border border-indigo-500/10">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                      Need Creative Variations?
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Let Llama 3.1 brainstorm high-converting variant directions based on your hypothesis.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingVariants || !newName || !newHypothesis}
                    onClick={handleAiGenerateVariants}
                    className="inline-flex items-center gap-1.5 rounded bg-indigo-500 text-white px-2.5 py-1 text-xs font-semibold hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isGeneratingVariants ? (
                      <>
                        <div className="h-3 w-3 animate-spin rounded-full border border-white border-t-transparent"></div>
                        Brainstorming...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3 w-3" />
                        Brainstorm
                      </>
                    )}
                  </button>
                </div>

                {aiSuggestions.length > 0 && (
                  <div className="sm:col-span-2 space-y-2">
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Select AI Suggestion to Apply:</label>
                    <div className="grid gap-2">
                      {aiSuggestions.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setVariantAName(s.variantA);
                            setVariantBName(s.variantB);
                          }}
                          className="text-left w-full rounded-lg border border-border bg-card p-2.5 text-xs hover:border-indigo-500 hover:bg-indigo-500/5 transition-all flex justify-between items-center"
                        >
                          <div className="space-y-0.5">
                            <div><span className="font-bold text-muted-foreground">A:</span> {s.variantA}</div>
                            <div><span className="font-bold text-indigo-500">B:</span> {s.variantB}</div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-indigo-500" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold block mb-1">Initial Status</label>
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={newStatus === "active"}
                        onChange={() => setNewStatus("active")}
                        className="accent-primary"
                      />
                      Active (Collecting data)
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={newStatus === "completed"}
                        onChange={() => setNewStatus("completed")}
                        className="accent-primary"
                      />
                      Completed
                    </label>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold block mb-1">Notes (Optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Provide any additional notes or details regarding this experiment..."
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary resize-none"
                  />
                </div>
              </div>

              {/* Variants */}
              <div className="border-t border-border/60 pt-4 grid gap-6 sm:grid-cols-2">
                {/* Variant A */}
                <div className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border/40">
                  <span className="text-xs font-bold text-primary">Variant A (Control)</span>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Variant Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Control - Generic Intro"
                      value={variantAName}
                      onChange={(e) => setVariantAName(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase block">Imps</label>
                      <input
                        type="number"
                        value={variantAImpressions}
                        onChange={(e) => setVariantAImpressions(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase block">Clicks</label>
                      <input
                        type="number"
                        value={variantAClicks}
                        onChange={(e) => setVariantAClicks(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase block">Convs</label>
                      <input
                        type="number"
                        value={variantAConversions}
                        onChange={(e) => setVariantAConversions(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase block">Spend ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={variantASpend}
                        onChange={(e) => setVariantASpend(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Variant B */}
                <div className="space-y-4 bg-indigo-500/5 p-4 rounded-xl border border-indigo-500/10">
                  <span className="text-xs font-bold text-indigo-500">Variant B (Test)</span>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Variant Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Test - Dramatic Hook"
                      value={variantBName}
                      onChange={(e) => setVariantBName(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-indigo-500 uppercase block">Imps</label>
                      <input
                        type="number"
                        value={variantBImpressions}
                        onChange={(e) => setVariantBImpressions(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-indigo-500 uppercase block">Clicks</label>
                      <input
                        type="number"
                        value={variantBClicks}
                        onChange={(e) => setVariantBClicks(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-indigo-500 uppercase block">Convs</label>
                      <input
                        type="number"
                        value={variantBConversions}
                        onChange={(e) => setVariantBConversions(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-indigo-500 uppercase block">Spend ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={variantBSpend}
                        onChange={(e) => setVariantBSpend(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-border/60 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow-sm hover:bg-primary/95 transition-all"
                >
                  Save Experiment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExperimentsClient() {
  return (
    <Suspense fallback={
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    }>
      <ExperimentsContent />
    </Suspense>
  );
}
