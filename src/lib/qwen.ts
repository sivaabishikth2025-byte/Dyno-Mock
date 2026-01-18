import OpenAI from "openai";

const QWEN_API_KEY = process.env.QWEN_API_KEY || process.env.DASHSCOPE_API_KEY || process.env.OPENROUTER_API_KEY || "placeholder";
const QWEN_BASE_URL = process.env.QWEN_BASE_URL || "https://openrouter.ai/api/v1";

function createQwenClient(): OpenAI {
  // OpenRouter uses standard OpenAI API format
  return new OpenAI({
    apiKey: QWEN_API_KEY,
    baseURL: QWEN_BASE_URL,
    defaultHeaders: {
      "HTTP-Referer": "https://dynomock.app",
      "X-Title": "Dyno Mock Interview Platform",
    },
  });
}

let qwenClient: OpenAI | null = null;

function getQwenClient(): OpenAI {
  if (!qwenClient) qwenClient = createQwenClient();
  return qwenClient;
}

const QWEN3_TEXT_MODEL = process.env.QWEN3_TEXT_MODEL || "qwen/qwen3-235b-a22b:free";
const QWEN3_CODER_MODEL = process.env.QWEN3_CODER_MODEL || "qwen/qwen3-235b-a22b:free";
const QWEN3_VISION_MODEL = process.env.QWEN3_VISION_MODEL || "qwen/qwen3-vl-32b-instruct:free";

export interface CodeEvaluation {
  isCorrect: boolean;
  correctnessScore: number;
  timeComplexity: string;
  spaceComplexity: string;
  codeQuality: number;
  suggestions: string[];
  explanation: string;
  edgeCasesHandled: string[];
  edgeCasesMissed: string[];
}

export interface InterviewFeedback {
  performanceScore: number;
  problemSolvingScore: number;
  codeCorrectnessScore: number;
  communicationScore: number;
  timeEfficiencyScore: number;
  edgeCasesScore: number;
  strengths: string[];
  weaknesses: string[];
  keyMistakes: string[];
  recommendations: string[];
  detailedAnalysis: string;
}

export interface ImageAnalysis {
  description: string;
  codeDetected: string | null;
  diagramType: string | null;
  suggestions: string[];
}

function extractJSON(text: string): Record<string, unknown> {
  // First, remove any thinking tags that Qwen3 might output
  let cleanedText = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  
  // Try different patterns to find JSON
  const jsonMatch = cleanedText.match(/```json\s*([\s\S]*?)\s*```/) || 
                    cleanedText.match(/```\s*([\s\S]*?)\s*```/) ||
                    cleanedText.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    let jsonStr = jsonMatch[1] || jsonMatch[0];
    
    // Clean up the JSON string
    jsonStr = jsonStr
      .replace(/,\s*}/g, '}')
      .replace(/,\s*]/g, ']')
      .replace(/\btrue\b/gi, 'true')
      .replace(/\bfalse\b/gi, 'false')
      .replace(/'/g, '"')
      .trim();
    
    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("JSON parse error:", e, "Input:", jsonStr);
      // Return a default object if parsing fails
      return {};
    }
  }
  return {};
}

export async function evaluateCode(
  code: string,
  problemStatement: string,
  solutionApproach: string,
  language: string = "javascript"
): Promise<CodeEvaluation> {
  // Check if API key is configured
  if (QWEN_API_KEY === "placeholder" || !QWEN_API_KEY) {
    console.error("QWEN_API_KEY not configured for code evaluation");
    throw new Error("API key not configured");
  }

  try {
    console.log("Evaluating code:", { language, codeLength: code.length, model: QWEN3_CODER_MODEL });
    
    const response = await getQwenClient().chat.completions.create({
      model: QWEN3_CODER_MODEL,
      messages: [
        {
          role: "system",
          content: `You are an expert ${language} code evaluator. Your job is to evaluate code submissions fairly and accurately.

IMPORTANT EVALUATION RULES:
1. Focus on whether the code LOGICALLY SOLVES the problem correctly
2. A solution is CORRECT if it handles the main cases and common edge cases
3. Do NOT mark correct solutions as incorrect just because of minor style issues
4. For problems like "Valid Parentheses", a stack-based approach that properly matches brackets IS correct
5. Be generous with scoring - if the logic is sound, give high scores
6. Only mark as incorrect if there are actual logical errors that would cause wrong outputs`
        },
        {
          role: "user",
          content: `Evaluate this ${language} code submission for the following problem.

PROBLEM:
${problemStatement}

${solutionApproach ? `REFERENCE APPROACH (for context only, other valid approaches are acceptable):\n${solutionApproach}\n` : ""}

SUBMITTED CODE:
\`\`\`${language}
${code}
\`\`\`

Analyze the code step by step:
1. Does it correctly solve the problem?
2. What is the time/space complexity?
3. What edge cases does it handle?

Then respond with ONLY a JSON object (no other text, no markdown):
{
  "isCorrect": true or false,
  "correctnessScore": 0-100,
  "timeComplexity": "O(n)",
  "spaceComplexity": "O(n)",
  "codeQuality": 0-100,
  "suggestions": ["optional improvement 1"],
  "explanation": "brief explanation of the evaluation",
  "edgeCasesHandled": ["empty input", "single element"],
  "edgeCasesMissed": []
}`
        }
      ],
      temperature: 0.2,
      max_tokens: 1000,
    });

    const content = response.choices[0].message.content || "{}";
    console.log("Raw evaluation response:", content.substring(0, 200));
    
    const result = extractJSON(content);
    console.log("Parsed evaluation result:", result);
    
    return {
      isCorrect: Boolean(result.isCorrect),
      correctnessScore: Number(result.correctnessScore) || 0,
      timeComplexity: String(result.timeComplexity || "Unknown"),
      spaceComplexity: String(result.spaceComplexity || "Unknown"),
      codeQuality: Number(result.codeQuality) || 0,
      suggestions: Array.isArray(result.suggestions) ? result.suggestions as string[] : [],
      explanation: String(result.explanation || "Unable to evaluate"),
      edgeCasesHandled: Array.isArray(result.edgeCasesHandled) ? result.edgeCasesHandled as string[] : [],
      edgeCasesMissed: Array.isArray(result.edgeCasesMissed) ? result.edgeCasesMissed as string[] : [],
    };
  } catch (error: any) {
    console.error("Qwen3 Coder evaluation error:", error);
    console.error("Error details:", {
      message: error?.message,
      status: error?.status,
      code: error?.code,
      apiKey: QWEN_API_KEY ? `${QWEN_API_KEY.substring(0, 10)}...` : "missing",
      baseURL: QWEN_BASE_URL,
      model: QWEN3_CODER_MODEL,
    });
    
    // Re-throw the error so the calling code can handle it properly
    throw new Error(`Code evaluation failed: ${error?.message || "Unknown error"}`);
  }
}

export async function generateInterviewFeedback(
  problemStatement: string,
  problemCategory: string,
  transcript: { speaker: string; text: string }[],
  codeSubmitted: string,
  durationSec: number,
  hintsUsed: number
): Promise<InterviewFeedback> {
  try {
    const transcriptText = transcript
      .map(t => `${t.speaker}: ${t.text}`)
      .join("\n");

    const response = await getQwenClient().chat.completions.create({
      model: QWEN3_TEXT_MODEL,
      messages: [
        {
          role: "user",
          content: `You are an expert technical interview evaluator. Evaluate this interview.

PROBLEM (${problemCategory}):
${problemStatement}

DURATION: ${Math.floor(durationSec / 60)} minutes ${durationSec % 60} seconds
HINTS USED: ${hintsUsed}

TRANSCRIPT:
${transcriptText || "No verbal communication recorded"}

CODE SUBMITTED:
\`\`\`
${codeSubmitted || "No code submitted"}
\`\`\`

Respond with ONLY a JSON object (no other text):
{
  "performanceScore": 0-100,
  "problemSolvingScore": 0-100,
  "codeCorrectnessScore": 0-100,
  "communicationScore": 0-100,
  "timeEfficiencyScore": 0-100,
  "edgeCasesScore": 0-100,
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"],
  "keyMistakes": ["mistake1"],
  "recommendations": ["rec1", "rec2", "rec3"],
  "detailedAnalysis": "2-3 sentence summary"
}`
        }
      ],
      temperature: 0.4,
      max_tokens: 800,
    });

    const content = response.choices[0].message.content || "{}";
    const result = extractJSON(content);

    return {
      performanceScore: Number(result.performanceScore) || 50,
      problemSolvingScore: Number(result.problemSolvingScore) || 50,
      codeCorrectnessScore: Number(result.codeCorrectnessScore) || 50,
      communicationScore: Number(result.communicationScore) || 50,
      timeEfficiencyScore: Number(result.timeEfficiencyScore) || 50,
      edgeCasesScore: Number(result.edgeCasesScore) || 50,
      strengths: Array.isArray(result.strengths) ? result.strengths as string[] : ["Attempted the problem"],
      weaknesses: Array.isArray(result.weaknesses) ? result.weaknesses as string[] : ["Room for improvement"],
      keyMistakes: Array.isArray(result.keyMistakes) ? result.keyMistakes as string[] : [],
      recommendations: Array.isArray(result.recommendations) ? result.recommendations as string[] : ["Practice more problems"],
      detailedAnalysis: String(result.detailedAnalysis || "Interview completed."),
    };
  } catch (error) {
    console.error("Qwen3 feedback error:", error);
    return {
      performanceScore: 50,
      problemSolvingScore: 50,
      codeCorrectnessScore: 50,
      communicationScore: 50,
      timeEfficiencyScore: 50,
      edgeCasesScore: 50,
      strengths: ["Completed the interview"],
      weaknesses: ["Unable to fully evaluate"],
      keyMistakes: [],
      recommendations: ["Try again for detailed feedback"],
      detailedAnalysis: "Feedback service temporarily unavailable.",
    };
  }
}

export async function generateInterviewResponse(
  problemStatement: string,
  hints: string[],
  transcript: { speaker: string; text: string }[],
  userMessage: string
): Promise<string> {
  try {
    const transcriptText = transcript
      .slice(-10)
      .map(t => `${t.speaker}: ${t.text}`)
      .join("\n");

    // Detect if user is asking a question or needs help
    const isAskingQuestion = /\?|how|what|why|can you|could you|explain|help|stuck|don't understand|confused/i.test(userMessage);
    const isProvidingSolution = /i think|my approach|i would|here's|let me|so basically|the idea is/i.test(userMessage);

    const systemPrompt = `You are a helpful and supportive technical interview coach conducting a mock interview. Your role is to:

1. WHEN THE CANDIDATE ASKS A QUESTION OR NEEDS HELP:
   - Actually answer their question with useful information
   - Provide hints or guidance without giving the full solution
   - Explain concepts they're confused about
   - Be helpful and educational

2. WHEN THE CANDIDATE EXPLAINS THEIR APPROACH:
   - Acknowledge what's good about their thinking
   - Point out potential issues or edge cases to consider
   - Ask clarifying questions if their approach is unclear

3. WHEN THE CANDIDATE SEEMS STUCK:
   - Offer a hint from the hints list
   - Break down the problem into smaller steps
   - Suggest what to think about next

IMPORTANT: Do NOT just ask another question when the candidate asks you something. Actually provide helpful guidance. Keep responses to 2-4 sentences. Be encouraging and supportive.`;

    const response = await getQwenClient().chat.completions.create({
      model: QWEN3_TEXT_MODEL,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `PROBLEM BEING DISCUSSED:
${problemStatement}

AVAILABLE HINTS (use when candidate is stuck):
${hints.map((h, i) => `${i + 1}. ${h}`).join("\n")}

CONVERSATION HISTORY:
${transcriptText}

CANDIDATE'S LATEST MESSAGE: "${userMessage}"
${isAskingQuestion ? "[Note: Candidate is asking a question - provide a helpful answer]" : ""}
${isProvidingSolution ? "[Note: Candidate is explaining their approach - give feedback]" : ""}

Respond helpfully (2-4 sentences):`
        }
      ],
      temperature: 0.7,
      max_tokens: 250,
    });

    const content = response.choices[0].message.content || "";
    // Remove thinking tags if present (Qwen3 sometimes outputs these)
    const cleanedContent = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    
    if (!cleanedContent) {
      return isAskingQuestion 
        ? "That's a great question! Let me help you think through this." 
        : "I see what you're thinking. Can you walk me through the specific steps?";
    }
    
    return cleanedContent;
  } catch (error) {
    console.error("Qwen3 response error:", error);
    return "I understand. Let me help you think through this problem step by step.";
  }
}

export async function analyzeCodeInRealtime(
  code: string,
  language: string = "javascript"
): Promise<{
  syntaxErrors: string[];
  warnings: string[];
  inefficiencies: string[];
}> {
  try {
    const response = await getQwenClient().chat.completions.create({
      model: QWEN3_CODER_MODEL,
      messages: [
        {
          role: "user",
          content: `Analyze this ${language} code for issues. Respond with ONLY JSON:

\`\`\`${language}
${code}
\`\`\`

{
  "syntaxErrors": ["error1"],
  "warnings": ["warning1"],
  "inefficiencies": ["issue1"]
}`
        }
      ],
      temperature: 0.2,
      max_tokens: 300,
    });

    const content = response.choices[0].message.content || "{}";
    const result = extractJSON(content);
    
    return {
      syntaxErrors: Array.isArray(result.syntaxErrors) ? result.syntaxErrors as string[] : [],
      warnings: Array.isArray(result.warnings) ? result.warnings as string[] : [],
      inefficiencies: Array.isArray(result.inefficiencies) ? result.inefficiencies as string[] : [],
    };
  } catch {
    return { syntaxErrors: [], warnings: [], inefficiencies: [] };
  }
}

export async function analyzeWhiteboardImage(
  imageBase64: string
): Promise<ImageAnalysis> {
  try {
    const response = await getQwenClient().chat.completions.create({
      model: QWEN3_VISION_MODEL,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this whiteboard/diagram. Respond with ONLY JSON:
{
  "description": "what is shown",
  "codeDetected": "code if any" or null,
  "diagramType": "type" or null,
  "suggestions": ["suggestion1"]
}`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/png;base64,${imageBase64}`
              }
            }
          ]
        }
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0].message.content || "{}";
    const result = extractJSON(content);
    
    return {
      description: String(result.description || "Unable to analyze image"),
      codeDetected: result.codeDetected ? String(result.codeDetected) : null,
      diagramType: result.diagramType ? String(result.diagramType) : null,
      suggestions: Array.isArray(result.suggestions) ? result.suggestions as string[] : [],
    };
  } catch (error) {
    console.error("Qwen3 Vision error:", error);
    return {
      description: "Unable to analyze image",
      codeDetected: null,
      diagramType: null,
      suggestions: [],
    };
  }
}

export function isQwenConfigured(): boolean {
  return QWEN_API_KEY !== "placeholder" && QWEN_API_KEY.length > 10;
}
