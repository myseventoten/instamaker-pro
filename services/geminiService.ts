import { GoogleGenAI, Type } from "@google/genai";

/**
 * Gemini AI 인스턴스를 생성합니다.
 */
const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === 'undefined' || apiKey === '') {
    throw new Error("API_KEY_MISSING");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * 텍스트 요약 서비스
 */
export const summarizeTextForSlides = async (longText: string, style: 'info' | 'magazine' = 'info') => {
  try {
    const ai = getAI();
    
    const styleInstructions = style === 'magazine' 
      ? `Style: Magazine (Editorial)
         - Softer, editorial rhythm, slightly poetic.
         - Use natural line breaks (\\n) for readability.
         - Vary sentence length for better pacing.
         - Focus on mood, atmosphere, and deep insights.`
      : `Style: Info (Practical)
         - Clear, structured, and highly practical.
         - Short, direct sentences.
         - Use numbers, steps, or checklist-like phrasing where possible.
         - Minimize emotional language and focus on facts/value.`;

    const prompt = `Transform the provided long text into 4-7 punchy and impactful sentences for an Instagram carousel. 
      Follow these rules:
      - Each slide must express only ONE distinct idea.
      - Do not repeat meanings across slides.
      - Keep output in Korean.
      - The last slide must be a short wrap-up or call-to-action (e.g., save this, try it out, remember this).
      
      - Slide 1 (Title Slide) STRICT rules (ONLY Slide 1):
        * MUST be a strong hook.
        * Do NOT end sentences with verb phrases such as "~입니다", "~합니다", "~세요", "~해야 합니다".
        * MUST use noun-ending or phrase-ending structures (e.g., "작은 변화", "더 나은 선택", "공간의 밀도", "생각의 전환").
        * Do NOT use periods (.) or formal sentence endings.
        * Write in clean, aesthetic headline-style Korean.

      ${styleInstructions}

      Input: ${longText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (e: any) {
    const status = e.status || 500;
    console.error(`[Summary Error] Status: ${status}`, e);
    throw e;
  }
};