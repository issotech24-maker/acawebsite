import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface GeneratedContent {
  original: string;
  translation: string;
  example: string;
  exampleTranslation: string;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  nextReview?: string;
  streak?: number;
  imageUrl?: string;
}

export async function generateLanguageContent(type: 'word' | 'verb' | 'phrase', language: string = 'German'): Promise<GeneratedContent> {
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, language }),
    });
    
    if (!response.ok) {
      throw new Error("Failed to generate content from server");
    }
    
    return await response.json();
  } catch (error) {
    console.error("Generate content error:", error);
    // Fallback to Gemini if server fails (optional, but let's stick to server for DeepSeek)
    throw error;
  }
}

export async function completeCardDetails(original: string, language: string = 'German'): Promise<GeneratedContent> {
  try {
    const response = await fetch("/api/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ original, language }),
    });
    
    if (!response.ok) {
      throw new Error("Failed to complete content from server");
    }
    
    return await response.json();
  } catch (error) {
    console.error("Complete content error:", error);
    throw error;
  }
}

export async function generateImageForContent(content: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A simple, clean, minimalist illustration of "${content}" for a language learning flashcard. White background, vibrant colors, no text.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation failed", error);
    return null;
  }
}
