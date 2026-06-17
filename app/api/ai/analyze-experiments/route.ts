import { NextResponse } from "next/server";
import { getExperiments } from "@/lib/queries";
import { generateAIChatCompletion } from "@/lib/ai";

export async function GET() {
  try {
    const experiments = getExperiments();
    
    if (experiments.length === 0) {
      return NextResponse.json({
        success: true,
        report: "No experiments found in the database. Please create some experiments to generate AI insights."
      });
    }

    const summaryData = experiments.map(e => ({
      name: e.name,
      type: e.type,
      status: e.status,
      hypothesis: e.hypothesis,
      winner: e.winner,
      improvement: e.improvement,
      confidence: e.confidence,
      variantA: {
        name: e.variantA.name,
        impressions: e.variantA.impressions,
        clicks: e.variantA.clicks,
        conversions: e.variantA.conversions
      },
      variantB: {
        name: e.variantB.name,
        impressions: e.variantB.impressions,
        clicks: e.variantB.clicks,
        conversions: e.variantB.conversions
      }
    }));

    const prompt = `You are a world-class growth architect and performance marketing audit consultant.
Analyze the following marketing experiments run on our platform:
${JSON.stringify(summaryData, null, 2)}

Provide a highly professional, detailed, and actionable performance marketing audit report in beautiful Markdown format.
Focus on:
1. **Executive Summary**: A summary of overall performance, win rates, and relative uplift across categories.
2. **Key Winning Creative/Copy Patterns**: What elements (e.g., hooks, thumbnails, captions) consistently trigger higher CTR and CR?
3. **Audience Demographics & Cohort Analysis**: Insights from audience targeting tests.
4. **Three Strategic Recommendations**: Actionable growth hacks or next experiments we should immediately run based on this data.

Write with high analytical rigor, keeping the tone sharp, professional, and directly focused on maximizing ROI, CPA, and CTR.`;

    const report = await generateAIChatCompletion([
      { role: "system", content: "You are an expert performance marketing consultant. You respond only with structured, clean Markdown reports." },
      { role: "user", content: prompt }
    ]);

    return NextResponse.json({ success: true, report });
  } catch (error: any) {
    console.error("Error analyzing experiments:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
