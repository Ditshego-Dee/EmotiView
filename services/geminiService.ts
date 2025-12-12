import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, Sentiment } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sentiment: {
      type: Type.STRING,
      enum: [Sentiment.Positive, Sentiment.Negative, Sentiment.Neutral],
      description: "The overall sentiment of the text."
    },
    emotion: {
      type: Type.STRING,
      description: "The specific emotion detected. Choose from a diverse range such as: Joy, Excitement, Gratitude, Trust, Admiration, Optimism, Relief, Sadness, Anger, Fear, Disgust, Disappointment, Annoyance, Anxiety, Surprise, Anticipation, Confusion, Neutral."
    },
    isSarcastic: {
      type: Type.BOOLEAN,
      description: "True if the text contains sarcasm or irony, False otherwise."
    },
    confidence: {
      type: Type.NUMBER,
      description: "A score between 0.0 and 1.0 indicating confidence in the classification."
    },
    keywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of 3-5 keywords or phrases driving the sentiment."
    },
    explanation: {
      type: Type.STRING,
      description: "A brief textual explanation of why this sentiment was chosen."
    }
  },
  required: ["sentiment", "emotion", "isSarcastic", "confidence", "keywords", "explanation"]
};

export const analyzeTextSingle = async (text: string): Promise<Omit<AnalysisResult, 'id' | 'text' | 'source'>> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Analyze the sentiment, emotion, and sarcasm of the following text: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        systemInstruction: "You are an expert linguistic analyst (EmotiView AI). Classify sentiment accurately. Detect specific emotions (e.g. Joy, Anger). Detect sarcasm. Extract key phrases."
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from Gemini");

    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const analyzeBatch = async (texts: string[], sourceName: string): Promise<AnalysisResult[]> => {
  const BATCH_SIZE = 5; 
  const results: AnalysisResult[] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const chunk = texts.slice(i, i + BATCH_SIZE);
    
    const promises = chunk.map(async (text, idx) => {
      try {
        const result = await analyzeTextSingle(text);
        return {
          id: `${sourceName}-${i + idx}-${Date.now()}`,
          text: text,
          ...result,
          source: sourceName
        };
      } catch (err) {
        return {
          id: `${sourceName}-${i + idx}-error`,
          text: text,
          sentiment: Sentiment.Neutral,
          emotion: "Unknown",
          isSarcastic: false,
          confidence: 0,
          keywords: ["error"],
          explanation: "Failed to process this specific item.",
          source: sourceName
        };
      }
    });

    const chunkResults = await Promise.all(promises);
    results.push(...chunkResults);
  }

  return results;
};