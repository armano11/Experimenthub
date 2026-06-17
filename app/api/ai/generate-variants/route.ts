import { NextResponse } from "next/server";
import { generateAIChatCompletion } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const { type, name, hypothesis } = await req.json();

    if (!name || !hypothesis) {
      return NextResponse.json({ success: false, error: "Name and hypothesis are required." }, { status: 400 });
    }

    const prompt = `You are a world-class growth hacker and performance marketing copywriter.
Based on the following experiment parameters:
- Test Type: ${type}
- Experiment Name: ${name}
- Hypothesis: ${hypothesis}

Suggest 3 creative option pairs for A/B testing (Variant A as control, and Variant B as test variant).
Keep the copy extremely punchy, short (under 60 characters for text variants), and highly optimized for Click-Through Rate (CTR).

Your output MUST be a valid JSON object only. Do NOT include any markdown code blocks, backticks, explanatory text, or preamble. Return ONLY this exact JSON format:
{
  "suggestions": [
    {
      "variantA": "Control Variant Suggestion Copy",
      "variantB": "Test Variant Suggestion Copy"
    },
    {
      "variantA": "Control Variant Suggestion Copy 2",
      "variantB": "Test Variant Suggestion Copy 2"
    },
    {
      "variantA": "Control Variant Suggestion Copy 3",
      "variantB": "Test Variant Suggestion Copy 3"
    }
  ]
}`;

    const aiResponse = await generateAIChatCompletion([
      { role: "system", content: "You are a performance marketer that speaks only in pure JSON." },
      { role: "user", content: prompt }
    ]);

    // Parse response, cleaning any markdown fences if present
    const cleanJsonText = aiResponse
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    try {
      const data = JSON.parse(cleanJsonText);
      return NextResponse.json({ success: true, suggestions: data.suggestions || [] });
    } catch (parseError) {
      console.warn("JSON parse failed, returning fallback parser", cleanJsonText);
      // Fallback regex parsing if JSON is slightly malformed
      const suggestions: { variantA: string; variantB: string }[] = [];
      const matches = [...cleanJsonText.matchAll(/"variantA":\s*"([^"]+)",\s*"variantB":\s*"([^"]+)"/g)];
      for (const match of matches) {
        suggestions.push({ variantA: match[1], variantB: match[2] });
      }
      if (suggestions.length > 0) {
        return NextResponse.json({ success: true, suggestions });
      }
      throw new Error("Unable to parse AI response into valid variant suggestions.");
    }
  } catch (error: any) {
    console.error("Error generating variants:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
