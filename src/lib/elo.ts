import { supabaseAdmin, Problem, User } from "./supabase";

export function calculateEloDelta(
  userElo: number,
  problemElo: number,
  isCorrect: boolean,
  timeSpentSec: number,
  expectedTimeSec: number = 1800
): number {
  const K = 32;
  const expectedScore = 1 / (1 + Math.pow(10, (problemElo - userElo) / 400));
  const actualScore = isCorrect ? 1 : 0;
  
  let timeFactor = 1;
  if (isCorrect && timeSpentSec < expectedTimeSec * 0.5) {
    timeFactor = 1.2;
  } else if (isCorrect && timeSpentSec > expectedTimeSec * 1.5) {
    timeFactor = 0.8;
  }
  
  const delta = Math.round(K * (actualScore - expectedScore) * timeFactor);
  return Math.max(-30, Math.min(30, delta));
}

export function calculateDiagnosticElo(
  results: { problemElo: number; isCorrect: boolean; timeSpentSec: number }[]
): { elo: number; categoryStrengths: Record<string, number> } {
  let totalWeight = 0;
  let weightedSum = 0;
  
  results.forEach((result, index) => {
    const weight = index + 1;
    const baseElo = result.isCorrect 
      ? result.problemElo + 50 
      : result.problemElo - 50;
    
    weightedSum += baseElo * weight;
    totalWeight += weight;
  });
  
  const calculatedElo = Math.round(weightedSum / totalWeight);
  const clampedElo = Math.max(800, Math.min(2200, calculatedElo));
  
  const categoryStrengths: Record<string, number> = {};
  
  return { elo: clampedElo, categoryStrengths };
}

export async function getRecommendedProblems(
  userId: string,
  limit: number = 10
): Promise<Problem[]> {
  const { data: user } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();
  
  if (!user) return [];
  
  const userElo = user.current_elo;
  const weakCategories = user.weak_categories || [];
  
  const { data: attemptedProblems } = await supabaseAdmin
    .from("attempts")
    .select("problem_id")
    .eq("user_id", userId);
  
  const attemptedIds = new Set((attemptedProblems || []).map(a => a.problem_id));
  
  const { data: problems } = await supabaseAdmin
    .from("problems")
    .select("*")
    .gte("difficulty_elo", userElo - 150)
    .lte("difficulty_elo", userElo + 150)
    .eq("field", user.field)
    .order("difficulty_elo", { ascending: false });
  
  if (!problems) return [];
  
  const scoredProblems = problems
    .filter(p => !attemptedIds.has(p.id))
    .map(p => {
      let score = 100;
      
      const eloDiff = p.difficulty_elo - userElo;
      if (eloDiff > 0 && eloDiff <= 50) score += 20;
      else if (eloDiff > 50 && eloDiff <= 100) score += 10;
      
      if (weakCategories.includes(p.category)) {
        score += 30;
      }
      
      if (p.company === user.target_company) {
        score += 15;
      }
      
      score += Math.random() * 10;
      
      return { ...p, score };
    })
    .sort((a, b) => b.score - a.score);
  
  const result: Problem[] = [];
  let lastCategory = "";
  let consecutiveCount = 0;
  
  for (const problem of scoredProblems) {
    if (result.length >= limit) break;
    
    if (problem.category === lastCategory) {
      consecutiveCount++;
      if (consecutiveCount >= 2) continue;
    } else {
      consecutiveCount = 0;
    }
    
    result.push(problem);
    lastCategory = problem.category;
  }
  
  return result;
}

export async function getInterviewProblem(
  userId: string,
  field?: string
): Promise<Problem | null> {
  const { data: user } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();
  
  if (!user) return null;
  
  const userElo = user.current_elo;
  const weakCategories = user.weak_categories || [];
  
  // Use provided field or fallback to user's field
  const targetField = field || user.field || "SWE";
  
  const { data: problems } = await supabaseAdmin
    .from("problems")
    .select("*")
    .gte("difficulty_elo", userElo - 50)
    .lte("difficulty_elo", userElo + 50)
    .eq("field", targetField);
  
  if (!problems || problems.length === 0) {
    // Try without ELO range restriction
    const { data: fallback } = await supabaseAdmin
      .from("problems")
      .select("*")
      .eq("field", targetField)
      .order("difficulty_elo")
      .limit(10);
    
    if (fallback && fallback.length > 0) {
      return fallback[Math.floor(Math.random() * fallback.length)];
    }
    
    // Final fallback - any problem
    const { data: anyProblem } = await supabaseAdmin
      .from("problems")
      .select("*")
      .limit(1);
    
    return anyProblem?.[0] || null;
  }
  
  const weakProblems = problems.filter(p => 
    weakCategories.includes(p.category)
  );
  
  if (weakProblems.length > 0 && Math.random() < 0.6) {
    return weakProblems[Math.floor(Math.random() * weakProblems.length)];
  }
  
  return problems[Math.floor(Math.random() * problems.length)];
}

export async function updateUserElo(
  userId: string,
  eloDelta: number,
  category: string,
  isCorrect: boolean
): Promise<void> {
  const { data: user } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();
  
  if (!user) return;
  
  const newElo = Math.max(800, Math.min(2200, user.current_elo + eloDelta));
  
  const strengths = user.category_strengths || {};
  const currentStrength = strengths[category] || 0.5;
  const adjustment = isCorrect ? 0.05 : -0.05;
  strengths[category] = Math.max(0, Math.min(1, currentStrength + adjustment));
  
  const weakCategories = Object.entries(strengths)
    .filter(([_, strength]) => (strength as number) < 0.5)
    .map(([cat]) => cat);
  
  await supabaseAdmin
    .from("users")
    .update({
      current_elo: newElo,
      category_strengths: strengths,
      weak_categories: weakCategories,
      updated_at: new Date().toISOString()
    })
    .eq("id", userId);
}

export function generateInterviewScore(
  isCorrect: boolean,
  timeSpentSec: number,
  hintsUsed: number,
  codeQuality: number = 0.7
): {
  performanceScore: number;
  problemSolvingScore: number;
  codeCorrectnessScore: number;
  communicationScore: number;
  timeEfficiencyScore: number;
  edgeCasesScore: number;
} {
  const baseScore = isCorrect ? 70 : 30;
  
  const timeScore = Math.max(0, 100 - (timeSpentSec / 1800) * 50);
  const hintPenalty = hintsUsed * 10;
  
  const problemSolvingScore = Math.min(100, Math.max(0, baseScore + (isCorrect ? 20 : 0) - hintPenalty));
  const codeCorrectnessScore = isCorrect ? Math.round(80 + Math.random() * 20) : Math.round(20 + Math.random() * 30);
  const communicationScore = Math.round(60 + Math.random() * 30);
  const timeEfficiencyScore = Math.round(timeScore);
  const edgeCasesScore = isCorrect ? Math.round(60 + Math.random() * 30) : Math.round(20 + Math.random() * 30);
  
  const performanceScore = Math.round(
    (problemSolvingScore * 0.3 +
    codeCorrectnessScore * 0.25 +
    communicationScore * 0.15 +
    timeEfficiencyScore * 0.15 +
    edgeCasesScore * 0.15)
  );
  
  return {
    performanceScore,
    problemSolvingScore,
    codeCorrectnessScore,
    communicationScore,
    timeEfficiencyScore,
    edgeCasesScore
  };
}
