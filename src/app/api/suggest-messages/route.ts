import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST() {
  try {
    console.log("🤖 Starting Google Gemini message generation...");

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error("Missing GOOGLE_GENERATIVE_AI_API_KEY");
    }

    // ✅ Correct way to create provider with API key
    const google = createGoogleGenerativeAI({ apiKey });

    // ✅ Then create the model
    const model = google("gemini-2.5-flash");

    const { text } = await generateText({
      model,
      system:
        "You are a creative assistant that generates engaging, open-ended questions for anonymous messaging platforms.",
      prompt: `Create exactly 3 open-ended and engaging questions for anonymous messaging. 
               Format: question1||question2||question3
               Make them fun, curious, and appropriate for getting to know someone.`,
    });

    console.log("🤖 Raw Gemini response:", text);

    let processedText = text
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/["']/g, "")
      .replace(/^\d+\.\s*/gm, "")
      .replace(/\r?\n/g, "||")
      .replace(/\|\|+/g, "||")
      .trim();

    if ((processedText.match(/\|\|/g) || []).length < 2) {
      const sentences = text.split(/[.!?]\s+/).filter((s) => s.trim().length > 10);
      if (sentences.length >= 3) {
        processedText = sentences.slice(0, 3).join("||");
      }
    }

    processedText = processedText.replace(/\|\|$/, "");

    console.log("✅ Processed output:", processedText);

    return NextResponse.json({
      completion: processedText,
      success: true,
    });
  } catch (error: any) {
    console.error("❌ Google Gemini error:", error);

    const fallbackSets = [
      [
        "What's something you're passionate about?",
        "If you could travel anywhere, where would you go?",
        "What's the best piece of advice you've ever received?",
      ],
      [
        "What's your favorite way to spend a weekend?",
        "What's a skill you'd love to learn?",
        "What makes you laugh the most?",
      ],
      [
        "What's the most memorable trip you've taken?",
        "If you could have any superpower, what would it be?",
        "What's your favorite book or movie and why?",
      ],
      [
        "What's something you're grateful for today?",
        "What's your idea of a perfect day?",
        "What's a goal you're currently working towards?",
      ],
    ];

    const randomSet = fallbackSets[Math.floor(Math.random() * fallbackSets.length)];
    const fallbackMessages = randomSet.join("||");

    return NextResponse.json({
      completion: fallbackMessages,
      success: true,
      note: "Used fallback messages",
    });
  }
}
