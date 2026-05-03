import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { Plus, Target, TrendingUp, AlertCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import { analyzeNutrition } from '../lib/gemini';
import { supabase, Recipe, NutritionLog, UserGoals } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const GRADE_COLORS: Record<string, string> = { A: 'text-green-600 bg-green-100', B: 'text-blue-600 bg-blue-100', C: 'text-yellow-600 bg-yellow-100', D: 'text-red-600 bg-red-100' };
const MACRO_COLORS = ['#FF6B35', '#2D6A4F', '#3B82F6'];

type AnalysisResult = {
  calories: number; protein: number; carbs: number; fats: number;
  fiber: number; sugar: number; sodium: number;
  vitamins: Record<string, number>;
  minerals: Record<string, number>;
  grade: string;
  health_summary: string;
};

export default function NutritionAnalyzer() {
  const { user } = useAuth();
  const [recipeText, setRecipeText] = useState('');
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [todayLogs, setTodayLogs] = useState<NutritionLog[]>([]);
  const [weekLogs, setWeekLogs] = useState<{ date: string; calories: number }[]>([]);
  const [logForm, setLogForm] = useState({ mealName: '', mealType: 'lunch' });
  const [loggingMeal, setLoggingMeal] = useState(false);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  async function loadData() {
    const today = new Date().toISOString().split('T')[0];
    const [recipesRes, goalsRes, logsRes, weekRes] = await Promise.all([
      supabase.from('recipes').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('user_goals').select('*').eq('user_id', user!.id).maybeSingle(),
      supabase.from('nutrition_logs').select('*').eq('user_id', user!.id).eq('logged_date', today).order('created_at', { ascending: false }),
      supabase.from('nutrition_logs').select('logged_date, calories').eq('user_id', user!.id)
        .gte('logged_date', new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]).order('logged_date'),
    ]);
    if (recipesRes.data) setSavedRecipes(recipesRes.data as Recipe[]);
    if (goalsRes.data) setGoals(goalsRes.data as UserGoals);
    if (logsRes.data) setTodayLogs(logsRes.data as NutritionLog[]);
    if (weekRes.data) {
      const map: Record<string, number> = {};
      (weekRes.data as { logged_date: string; calories: number }[]).forEach(r => {
        map[r.logged_date] = (map[r.logged_date] || 0) + r.calories;
      });
      setWeekLogs(Object.entries(map).map(([date, calories]) => ({ date: date.slice(5), calories })));
    }
  }

  async function analyze() {
    if (!recipeText.trim()) { toast.error('Enter a recipe to analyze'); return; }
    setLoading(true); setError('');
    try {
      const res = await analyzeNutrition(recipeText);
      setResult(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Analysis failed';
      setError(msg.includes('API_KEY') ? 'Add VITE_GEMINI_API_KEY to your .env file.' : msg);
    } finally {
      setLoading(false);
    }
  }

  async function logMeal() {
    if (!result || !user) return;
    if (!logForm.mealName.trim()) { toast.error('Enter a meal name'); return; }
    setLoggingMeal(true);
    const { error } = await supabase.from('nutrition_logs').insert({
      user_id: user.id,
      meal_name: logForm.mealName,
      meal_type: logForm.mealType,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fats: result.fats,
      fiber: result.fiber,
      sugar: result.sugar,
      sodium: result.sodium,
      logged_date: new Date().toISOString().split('T')[0],
    });
    if (error) { toast.error('Failed to log meal'); }
    else { toast.success('Meal logged successfully!'); await loadData(); }
    setLoggingMeal(false);
  }

  async function updateGoals(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      user_id: user!.id,
      daily_calories: Number(fd.get('calories')),
      daily_protein: Number(fd.get('protein')),
      daily_carbs: Number(fd.get('carbs')),
      daily_fats: Number(fd.get('fats')),
    };
    const { error } = await supabase.from('user_goals').upsert(data, { onConflict: 'user_id' });
    if (error) toast.error('Failed to update goals');
    else { toast.success('Goals updated!'); await loadData(); }
  }

  const todayCalories = todayLogs.reduce((s, l) => s + l.calories, 0);
  const todayProtein = todayLogs.reduce((s, l) => s + l.protein, 0);
  const todayCarbs = todayLogs.reduce((s, l) => s + l.carbs, 0);
  const todayFats = todayLogs.reduce((s, l) => s + l.fats, 0);

  const macroData = result ? [
    { name: 'Protein', value: result.protein },
    { name: 'Carbs', value: result.carbs },
    { name: 'Fats', value: result.fats },
  ] : [];

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-green-600" /> Nutrition Analyzer
          </h1>
          <p className="text-gray-500 text-sm mt-1">Analyze any recipe for detailed nutritional information</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input */}
          <div className="lg:col-span-1 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3">Analyze Recipe</h2>
              <textarea
                value={recipeText}
                onChange={e => setRecipeText(e.target.value)}
                placeholder="Paste recipe here... e.g.&#10;2 eggs&#10;1 cup spinach&#10;100g feta cheese&#10;1 tbsp olive oil&#10;..."
                rows={8}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-green-400 transition-colors resize-none"
              />
              {savedRecipes.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">Or select from saved recipes:</p>
                  <select
                    onChange={e => {
                      const r = savedRecipes.find(r => r.id === e.target.value);
                      if (r) setRecipeText(`${r.name}\n${(r.ingredients as string[]).join('\n')}\n\n${(r.instructions as string[]).join('\n')}`);
                    }}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-green-400"
                  >
                    <option value="">Select a recipe...</option>
                    {savedRecipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              )}
              {error && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}
              <button
                onClick={analyze}
                disabled={loading}
                className="w-full mt-3 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Analyzing...</> : 'Analyze Nutrition'}
              </button>
            </div>

            {/* Goals */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-orange-500" /> Daily Goals
              </h2>
              <form onSubmit={updateGoals} className="space-y-3">
                {[
                  { name: 'calories', label: 'Calories (kcal)', default: goals?.daily_calories || 2000 },
                  { name: 'protein', label: 'Protein (g)', default: goals?.daily_protein || 150 },
                  { name: 'carbs', label: 'Carbs (g)', default: goals?.daily_carbs || 250 },
                  { name: 'fats', label: 'Fats (g)', default: goals?.daily_fats || 65 },
                ].map(f => (
                  <div key={f.name}>
                    <label className="text-xs text-gray-500 block mb-1">{f.label}</label>
                    <input type="number" name={f.name} defaultValue={f.default} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-400" />
                  </div>
                ))}
                <button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-xl text-sm font-semibold transition-colors">
                  Update Goals
                </button>
              </form>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-2 space-y-5">
            {result ? (
              <>
                {/* Grade + Summary */}
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black flex-shrink-0 ${GRADE_COLORS[result.grade] || 'bg-gray-100 text-gray-600'}`}>
                      {result.grade}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">Nutrition Score: Grade {result.grade}</h3>
                      <p className="text-sm text-gray-600 leading-relaxed">{result.health_summary}</p>
                    </div>
                  </div>
                </div>

                {/* Macro Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Calories', value: result.calories, unit: 'kcal', color: 'bg-orange-50 text-orange-600' },
                    { label: 'Protein', value: result.protein, unit: 'g', color: 'bg-blue-50 text-blue-600' },
                    { label: 'Carbs', value: result.carbs, unit: 'g', color: 'bg-green-50 text-green-600' },
                    { label: 'Fats', value: result.fats, unit: 'g', color: 'bg-yellow-50 text-yellow-600' },
                    { label: 'Fiber', value: result.fiber, unit: 'g', color: 'bg-teal-50 text-teal-600' },
                    { label: 'Sugar', value: result.sugar, unit: 'g', color: 'bg-pink-50 text-pink-600' },
                    { label: 'Sodium', value: result.sodium, unit: 'mg', color: 'bg-red-50 text-red-600' },
                  ].map(n => (
                    <div key={n.label} className={`${n.color} rounded-xl p-3 text-center`}>
                      <p className="text-xl font-bold">{n.value}</p>
                      <p className="text-xs font-medium">{n.unit}</p>
                      <p className="text-xs opacity-70 mt-0.5">{n.label}</p>
                    </div>
                  ))}
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                    <h3 className="font-semibold text-gray-900 mb-3 text-sm">Macro Breakdown</h3>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={macroData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                          {macroData.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [`${v}g`, '']} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-4 mt-2">
                      {macroData.map((d, i) => (
                        <div key={d.name} className="flex items-center gap-1.5 text-xs">
                          <div className="w-2 h-2 rounded-full" style={{ background: MACRO_COLORS[i] }} />
                          <span className="text-gray-600">{d.name} {d.value}g</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {result.vitamins && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                      <h3 className="font-semibold text-gray-900 mb-3 text-sm">Vitamins & Minerals (%DV)</h3>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={Object.entries({ ...result.vitamins, ...result.minerals }).slice(0, 6).map(([k, v]) => ({ name: k, value: v }))}>
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                          <Tooltip formatter={(v: number) => [`${v}%`, 'DV']} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#2D6A4F" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Log Meal */}
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                  <h3 className="font-semibold text-gray-900 mb-3">Log This Meal</h3>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder="Meal name..."
                      value={logForm.mealName}
                      onChange={e => setLogForm(f => ({ ...f, mealName: e.target.value }))}
                      className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                    />
                    <select
                      value={logForm.mealType}
                      onChange={e => setLogForm(f => ({ ...f, mealType: e.target.value }))}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                    >
                      {['breakfast', 'lunch', 'dinner', 'snack'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                    </select>
                    <button onClick={logMeal} disabled={loggingMeal} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:bg-orange-300">
                      <Plus className="w-4 h-4" /> Log
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
                <TrendingUp className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-600 mb-2">No Analysis Yet</h3>
                <p className="text-sm text-gray-400">Enter a recipe on the left and click Analyze</p>
              </div>
            )}

            {/* Today's Log */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-4">Today's Food Log</h3>
              {todayLogs.length > 0 ? (
                <>
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      { label: 'Calories', value: Math.round(todayCalories), unit: 'kcal', goal: goals?.daily_calories || 2000, color: 'bg-orange-500' },
                      { label: 'Protein', value: Math.round(todayProtein), unit: 'g', goal: goals?.daily_protein || 150, color: 'bg-blue-500' },
                      { label: 'Carbs', value: Math.round(todayCarbs), unit: 'g', goal: goals?.daily_carbs || 250, color: 'bg-green-500' },
                      { label: 'Fats', value: Math.round(todayFats), unit: 'g', goal: goals?.daily_fats || 65, color: 'bg-yellow-500' },
                    ].map(m => (
                      <div key={m.label} className="text-center">
                        <p className="text-sm font-bold text-gray-800">{m.value}<span className="text-xs text-gray-400 font-normal">/{m.goal}{m.unit}</span></p>
                        <div className="h-1.5 bg-gray-100 rounded-full mt-1">
                          <div className={`h-full ${m.color} rounded-full`} style={{ width: `${Math.min(100, (m.value / m.goal) * 100)}%` }} />
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {todayLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between py-2 border-b border-gray-50 text-sm">
                        <div>
                          <span className="font-medium text-gray-700">{log.meal_name}</span>
                          <span className="ml-2 bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full text-xs">{log.meal_type}</span>
                        </div>
                        <span className="text-orange-500 font-semibold">{Math.round(log.calories)} kcal</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-gray-400 text-sm text-center py-6">No meals logged today</p>
              )}
            </div>

            {/* 7 Day Chart */}
            {weekLogs.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-4">7-Day Calorie History</h3>
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={weekLogs}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => [`${v} kcal`, 'Calories']} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Line type="monotone" dataKey="calories" stroke="#FF6B35" strokeWidth={2} dot={{ fill: '#FF6B35', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
