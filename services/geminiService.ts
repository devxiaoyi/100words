
import { GoogleGenAI, Type } from "@google/genai";
import { Axiom, Language, EvaluationResult } from '../types';

const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateNewPath = async (topicName: string, lang: Language): Promise<Axiom[]> => {
  const ai = getAiClient();

  const langInstruction = lang === 'zh'
    ? "Return the response in Chinese (simplified), but include the English term title."
    : "Return the response in English.";

  const prompt = `Generate 5 introductory "Axiom" cards for the topic: "${topicName}". 
  These should be structured for a beginner. 
  The concepts should be distinct and ordered from basic to advanced.
  
  Required Fields for each item:
  - id (integer)
  - title (string)
  - enTitle (string)
  - oneLiner (string): A one-sentence punchy definition.
  - deepDive (string): A paragraph explaining the concept simply.
  - analogy (string): A thought-provoking analogy.
  - firstPrinciples (string): The fundamental truth or physics behind it.
  - industrialApplication (string): Real-world example (companies, products).

  ${langInstruction}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              title: { type: Type.STRING },
              enTitle: { type: Type.STRING },
              oneLiner: { type: Type.STRING },
              deepDive: { type: Type.STRING },
              analogy: { type: Type.STRING },
              firstPrinciples: { type: Type.STRING },
              industrialApplication: { type: Type.STRING },
            },
            required: ["id", "title", "enTitle", "oneLiner", "deepDive", "analogy", "firstPrinciples", "industrialApplication"]
          }
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      // Ensure IDs are 1-5 and add reviewCount
      return data.map((item: any, index: number) => ({
        ...item,
        id: index + 1,
        reviewCount: 0
      }));
    }
    return [];
  } catch (error) {
    console.error("Failed to generate axioms:", error);
    throw error;
  }
};

export const extendTopicPath = async (
  topicName: string,
  existingAxioms: Axiom[],
  lang: Language
): Promise<Axiom[]> => {
  const ai = getAiClient();

  const langInstruction = lang === 'zh'
    ? "Return the response in Chinese (simplified), but include the English term title."
    : "Return the response in English.";

  // Providing context to avoid duplicates
  const existingTitles = existingAxioms.map(a => a.title).join(", ");
  const lastId = existingAxioms.length;

  const prompt = `
    Context: The user is learning about "${topicName}".
    They have already learned these concepts: ${existingTitles}.
    
    Task: Generate the NEXT 5 "Axiom" cards for this topic.
    1. They should logically follow the previous ones, moving into more intermediate/advanced concepts.
    2. Do NOT duplicate existing concepts.
    3. Start IDs from ${lastId + 1}.
    
    Required Fields: title, enTitle, oneLiner, deepDive, analogy, firstPrinciples, industrialApplication.
    
    ${langInstruction}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              title: { type: Type.STRING },
              enTitle: { type: Type.STRING },
              oneLiner: { type: Type.STRING },
              deepDive: { type: Type.STRING },
              analogy: { type: Type.STRING },
              firstPrinciples: { type: Type.STRING },
              industrialApplication: { type: Type.STRING },
            },
            required: ["id", "title", "enTitle", "oneLiner", "deepDive", "analogy", "firstPrinciples", "industrialApplication"]
          }
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return data.map((item: any) => ({
        ...item,
        reviewCount: 0
      }));
    }
    return [];
  } catch (error) {
    console.error("Failed to extend axioms:", error);
    throw error;
  }
};

export const evaluateAnalogy = async (
  axiom: Axiom,
  userText: string,
  lang: Language
): Promise<EvaluationResult> => {
  const ai = getAiClient();

  const prompt = `
      Context: The user is learning about "${axiom.title}" (${axiom.enTitle}).
      Concept Definition: ${axiom.oneLiner}
      
      User's Explanation/Analogy: "${userText}"
      
      Task: Evaluate if the user's explanation demonstrates understanding.
      1. Is it fundamentally correct? (true/false)
      2. Provide short, encouraging feedback (max 2 sentences). If wrong, gently correct.
      
      Language: Respond in ${lang === 'zh' ? 'Chinese' : 'English'}.
    `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCorrect: { type: Type.BOOLEAN },
            feedback: { type: Type.STRING }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return { isCorrect: false, feedback: "AI evaluation failed." };
  } catch (e) {
    console.error(e);
    return { isCorrect: true, feedback: "Great effort! (AI check unavailable)" };
  }
};
