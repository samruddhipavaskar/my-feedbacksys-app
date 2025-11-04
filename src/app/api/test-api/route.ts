import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    console.log("Testing OpenAI API key...");
    
    const { text } = await generateText({
      model: openai("gpt-3.5-turbo"),
      prompt: "Say 'Hello World' in a creative way",
    });

    console.log("OpenAI test successful:", text);
    
    return NextResponse.json({ 
      success: true, 
      message: text,
      note: "Your OpenAI API key is working!" 
    });
    
  } catch (error: any) {
    console.error("OpenAI test failed:", error);
    
    return NextResponse.json({ 
      success: false, 
      error: error.message,
      note: "Check your OpenAI API key and environment variables" 
    }, { status: 500 });
  }
}