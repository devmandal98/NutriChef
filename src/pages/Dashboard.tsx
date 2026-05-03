import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Flame, ChefHat, Heart, Zap, Search, ArrowRight, TrendingUp } from 'lucide-react';
import Navbar from '../components/Navbar';
import RecipeCard from '../components/RecipeCard';
import { StatCardSkeleton, RecipeCardSkeleton } from '../components/LoadingSkeleton';
import { supabase, Recipe, NutritionLog, UserGoals } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const MACRO_COLORS = ['#FF6B35', '#2D6A4F', '#3B82F6', '#8B5CF6'];

export default function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [todayLogs, setTodayLogs] = useState<NutritionLog[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [weeklyData, setWeeklyData] = useState<{ day: string; calories: number }[]>([]);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  async function loadData() {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];

    const [recipesRes, logsRes, goalsRes, weekRes] = await Promise.all([
      supabase.from('recipes').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(4),
      supabase.from('nutrition_logs').select('*').eq('user_id', user!.id).eq('logged_date', today),
      supabase.from('user_goals').select('*').eq('user_id', user!.id).maybeSingle(),
      supabase.from('nutrition_logs').select('logged_date, calories').eq('user_id', user!.id)
        .gte('logged_date', new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]),
    ]);

    if (recipesRes.data) setRecipes(recipesRes.data as Recipe[]);
    if (logsRes.data) setTodayLogs(logsRes.data as NutritionLog[]);
    if (goalsRes.data) setGoals(goalsRes.data as UserGoals);

    if (weekRes.data) {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const map: Record<string, number> = {};
      (weekRes.data as { logged_date: string; calories: number }[]).forEach(r => {
        const d = new Date(r.logged_date);
        const key = days[d.getDay()];
        map[key] = (map[key] || 0) + r.calories;
      });
      setWeeklyData(days.map(d => ({ day: d, calories: map[d] || 0 })));
    }
    setLoading(false);
  }

  const todayCalories = todayLogs.reduce((s, l) => s + l.calories, 0);
  const todayProtein = todayLogs.reduce((s, l) => s + l.protein, 0);
  const todayCarbs = todayLogs.reduce((s, l) => s + l.carbs, 0);
  const todayFats = todayLogs.reduce((s, l) => s + l.fats, 0);
  const favCount = recipes.filter(r => r.is_favorite).length;

  const macroChartData = [
    { name: 'Protein', value: Math.round(todayProtein) },
    { name: 'Carbs', value: Math.round(todayCarbs) },
    { name: 'Fats', value: Math.round(todayFats) },
    { name: 'Other', value: Math.max(0, Math.round(todayCalories / 4 - todayProtein - todayCarbs - todayFats)) },
  ].filter(d => d.value > 0);

  const stats = [
    { label: "Today's Calories", value: `${Math.round(todayCalories)}`, sub: `of ${goals?.daily_calories || 2000} kcal goal`, icon: Flame, color: 'bg-orange-50 text-orange-500', progress: Math.min(100, (todayCalories / (goals?.daily_calories || 2000)) * 100) },
    { label: 'Recipes This Week', value: recipes.length.toString(), sub: 'Generated & saved', icon: ChefHat, color: 'bg-green-50 text-green-600', progress: null },
    { label: 'Saved Recipes', value: favCount.toString(), sub: 'In your favorites', icon: Heart, color: 'bg-red-50 text-red-500', progress: null },
    { label: 'Daily Streak', value: '7', sub: 'Days in a row!', icon: Zap, color: 'bg-yellow-50 text-yellow-600', progress: null },
  ];

  const macroGoals = [
    { name: 'Calories', current: todayCalories, goal: goals?.daily_calories || 2000, color: 'bg-orange-500', unit: 'kcal' },
    { name: 'Protein', current: todayProtein, goal: goals?.daily_protein || 150, color: 'bg-blue-500', unit: 'g' },
    { name: 'Carbs', current: todayCarbs, goal: goals?.daily_carbs || 250, color: 'bg-green-500', unit: 'g' },
    { name: 'Fats', current: todayFats, goal: goals?.daily_fats || 65, color: 'bg-yellow-500', unit: 'g' },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              <span className="text-orange-500">{profile?.name?.split(' ')[0] || 'Chef'}</span>!
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">Here's your nutrition summary for today</p>
          </div>
          <button onClick={() => navigate('/generate')} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-orange-200">
            <ChefHat className="w-4 h-4" /> Generate Recipe
          </button>
        </div>

        {/* Search */}
        <div className="bg-white rounded-2xl border border-orange-100 p-4 mb-6 flex gap-3">
          <div className="flex-1 flex items-center gap-3 bg-orange-50 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-orange-400" />
            <input
              type="text"
              placeholder="Type ingredients and generate a recipe..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && navigate(`/generate?q=${encodeURIComponent(searchQuery)}`)}
              className="flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
            />
          </div>
          <button
            onClick={() => navigate(`/generate?q=${encodeURIComponent(searchQuery)}`)}
            className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            Generate <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {loading ? Array(4).fill(0).map((_, i) => <StatCardSkeleton key={i} />) : stats.map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-gray-500 font-medium">{s.label}</p>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900 mb-0.5">{s.value}</p>
              <p className="text-xs text-gray-400">{s.sub}</p>
              {s.progress !== null && (
                <div className="mt-3">
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: `${s.progress}%` }} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Charts */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Weekly Calorie Intake</h2>
              <div className="flex items-center gap-1 text-green-600 text-xs">
                <TrendingUp className="w-3.5 h-3.5" /> On track
              </div>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={weeklyData.length ? weeklyData : [{ day: 'Mon', calories: 0 }]}>
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: '8px', fontSize: 12 }}
                  formatter={(v: number) => [`${v} kcal`, 'Calories']}
                />
                <Bar dataKey="calories" fill="#FF6B35" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4">Today's Macros</h2>
            {macroChartData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={macroChartData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                      {macroChartData.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i % MACRO_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => [`${v}g`, '']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1 mt-2">
                  {macroChartData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: MACRO_COLORS[i] }} />
                        <span className="text-gray-600">{d.name}</span>
                      </div>
                      <span className="font-medium text-gray-800">{d.value}g</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
                <Flame className="w-8 h-8 mb-2 text-gray-200" />
                No meals logged today
              </div>
            )}
          </div>
        </div>

        {/* Nutrition Goals Progress */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Daily Nutrition Goal Progress</h2>
            <button onClick={() => navigate('/nutrition')} className="text-orange-500 text-xs hover:text-orange-600 font-medium flex items-center gap-1">
              Log Meal <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {macroGoals.map(m => {
              const pct = Math.min(100, (m.current / m.goal) * 100);
              return (
                <div key={m.name}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-gray-700">{m.name}</span>
                    <span className="text-gray-500">{Math.round(m.current)}{m.unit} / {m.goal}{m.unit}</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${m.color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{Math.round(pct)}% of daily goal</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Recipes */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 text-lg">Recent Recipes</h2>
            <button onClick={() => navigate('/recipes')} className="text-orange-500 text-sm hover:text-orange-600 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array(4).fill(0).map((_, i) => <RecipeCardSkeleton key={i} />)}
            </div>
          ) : recipes.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {recipes.map(r => (
                <RecipeCard key={r.id} recipe={r} onClick={() => navigate('/recipes')} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
              <ChefHat className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500 text-sm mb-4">No recipes yet. Generate your first one!</p>
              <button onClick={() => navigate('/generate')} className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors">
                Generate Recipe
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
