import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL || supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey
);

export type User = {
  id: string;
  name: string;
  email: string;
  field: "SWE" | "QF" | "IB";
  target_company: string | null;
  role_level: string;
  current_elo: number;
  category_strengths: Record<string, number>;
  weak_categories: string[];
  completed_diagnostic: boolean;
  created_at: string;
  updated_at: string;
};

export type Problem = {
  id: string;
  company: string;
  field: string;
  role_level: string;
  title: string;
  statement: string;
  difficulty_elo: number;
  category: string;
  solution_approach: string | null;
  hints: string[];
  test_cases: { input: string; output: string }[];
  starter_code: Record<string, string>;
  tags: string[];
  created_at: string;
};

export type Attempt = {
  id: string;
  user_id: string;
  problem_id: string;
  mode: "practice" | "diagnostic" | "voice";
  is_correct: boolean;
  score: number;
  time_spent_sec: number;
  code_submitted: string | null;
  feedback: {
    correctness?: string;
    complexity?: string;
    suggestions?: string[];
  };
  elo_delta: number;
  created_at: string;
};

export type Interview = {
  id: string;
  user_id: string;
  problem_id: string;
  transcript: { time: string; speaker: string; text: string }[];
  performance_score: number | null;
  problem_solving_score: number | null;
  code_correctness_score: number | null;
  communication_score: number | null;
  time_efficiency_score: number | null;
  edge_cases_score: number | null;
  strengths: string[];
  weaknesses: string[];
  key_mistakes: string[];
  recommendations: string[];
  overshoot_report: Record<string, unknown>;
  elo_change: number;
  duration_sec: number;
  status: "in_progress" | "completed";
  created_at: string;
};

export const DEMO_USER_ID = "11111111-1111-1111-1111-111111111111";
