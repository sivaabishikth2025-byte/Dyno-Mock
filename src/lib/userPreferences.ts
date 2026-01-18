// User preferences utility - client-side
// These are stored in localStorage after onboarding

export interface UserPreferences {
  field: "SWE" | "QF" | "IB";
  targetCompany: string;
  roleLevel: string;
  completedAt?: string;
}

export const FIELD_DISPLAY_NAMES: Record<string, string> = {
  SWE: "Software Engineering",
  QF: "Quantitative Finance",
  IB: "Investment Banking",
};

export const FIELD_CATEGORIES: Record<string, string[]> = {
  SWE: ["Arrays", "Strings", "Trees", "Graphs", "Dynamic Programming", "System Design", "Linked Lists"],
  QF: ["Probability", "Statistics", "Stochastic Calculus", "Brain Teasers", "Mental Math", "Options", "Market Making"],
  IB: ["Valuation", "DCF", "LBO", "M&A", "Accounting", "Behavioral", "Financial Statements"],
};

export function getUserPreferences(): UserPreferences | null {
  if (typeof window === "undefined") return null;
  
  const stored = localStorage.getItem("dyno_onboarding");
  if (!stored) return null;
  
  try {
    return JSON.parse(stored) as UserPreferences;
  } catch {
    return null;
  }
}

export function getUserField(): string {
  const prefs = getUserPreferences();
  return prefs?.field || "SWE"; // Default to SWE if not set
}

export function getFieldCategories(field?: string): string[] {
  const f = field || getUserField();
  return FIELD_CATEGORIES[f] || FIELD_CATEGORIES.SWE;
}

export function getFieldDisplayName(field?: string): string {
  const f = field || getUserField();
  return FIELD_DISPLAY_NAMES[f] || "Software Engineering";
}

export function hasCompletedOnboarding(): boolean {
  return getUserPreferences() !== null;
}



