import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  name: string;
  profile_pic: string;
  age: number;
  weight: number;
  height: number;
  goal: string;
  created_at: string;
};

export type Recipe = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  ingredients: string[];
  instructions: string[];
  cuisine: string;
  diet_type: string;
  meal_type: string;
  cook_time: string;
  servings: number;
  difficulty: string;
  nutrition_data: NutritionData;
  tips: string;
  is_favorite: boolean;
  created_at: string;
};

export type NutritionData = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sugar: number;
  sodium: number;
};

export type NutritionLog = {
  id: string;
  user_id: string;
  recipe_id?: string;
  meal_name: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sugar: number;
  sodium: number;
  logged_date: string;
  created_at: string;
};

export type ChatMessage = {
  id: string;
  user_id: string;
  message: string;
  role: 'user' | 'assistant';
  created_at: string;
};

export type UserGoals = {
  id: string;
  user_id: string;
  daily_calories: number;
  daily_protein: number;
  daily_carbs: number;
  daily_fats: number;
};
