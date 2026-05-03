import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Settings, Clock, Camera, Scale, Ruler, Target, Heart, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import { supabase, Recipe, NutritionLog } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getRecipeImage } from '../components/RecipeCard';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'recipes', label: 'My Recipes', icon: Heart },
  { id: 'history', label: 'Nutrition History', icon: Clock },
];

export default function Profile() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'profile');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [saving, setSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: profile?.name || '',
    age: profile?.age || 0,
    weight: profile?.weight || 0,
    height: profile?.height || 0,
    goal: profile?.goal || 'maintain',
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        name: profile.name || '',
        age: profile.age || 0,
        weight: profile.weight || 0,
        height: profile.height || 0,
        goal: profile.goal || 'maintain',
      });
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      loadRecipes();
      loadLogs();
    }
  }, [user]);

  async function loadRecipes() {
    const { data } = await supabase.from('recipes').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
    if (data) setRecipes(data as Recipe[]);
  }

  async function loadLogs() {
    const { data } = await supabase.from('nutrition_logs').select('*').eq('user_id', user!.id).order('logged_date', { ascending: false }).limit(30);
    if (data) setLogs(data as NutritionLog[]);
  }

  async function saveProfile() {
    setSaving(true);
    const { error } = await supabase.from('profiles').upsert({
      id: user!.id,
      name: profileForm.name,
      age: profileForm.age,
      weight: profileForm.weight,
      height: profileForm.height,
      goal: profileForm.goal,
    });
    if (error) toast.error('Failed to save');
    else { toast.success('Profile updated!'); await refreshProfile(); }
    setSaving(false);
  }

  async function deleteRecipe(id: string) {
    if (!confirm('Delete this recipe?')) return;
    const { error } = await supabase.from('recipes').delete().eq('id', id);
    if (error) toast.error('Failed to delete');
    else { toast.success('Recipe deleted'); setRecipes(prev => prev.filter(r => r.id !== id)); }
  }

  async function toggleFavorite(id: string, current: boolean) {
    const { error } = await supabase.from('recipes').update({ is_favorite: !current }).eq('id', id);
    if (!error) setRecipes(prev => prev.map(r => r.id === id ? { ...r, is_favorite: !current } : r));
  }

  const bmi = profileForm.weight && profileForm.height
    ? (profileForm.weight / ((profileForm.height / 100) ** 2)).toFixed(1)
    : null;
  const bmiCategory = bmi
    ? Number(bmi) < 18.5 ? { label: 'Underweight', color: 'text-blue-500' }
    : Number(bmi) < 25 ? { label: 'Normal', color: 'text-green-600' }
    : Number(bmi) < 30 ? { label: 'Overweight', color: 'text-yellow-600' }
    : { label: 'Obese', color: 'text-red-500' }
    : null;

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-green-500 rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
                {profile?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-orange-500 rounded-full flex items-center justify-center text-white hover:bg-orange-600 transition-colors">
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-900">{profile?.name || 'User'}</h1>
              <p className="text-gray-500 text-sm">{user?.email}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                <span>{recipes.length} recipes</span>
                <span>{recipes.filter(r => r.is_favorite).length} favorites</span>
                <span>{logs.length} meals logged</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-gray-100 p-1.5 mb-6 shadow-sm overflow-x-auto">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === t.id ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Personal Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={user?.email || ''} disabled className="w-full border border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 text-sm text-gray-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Health Goal</label>
                  <select value={profileForm.goal} onChange={e => setProfileForm(f => ({ ...f, goal: e.target.value }))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400">
                    <option value="lose">Lose Weight</option>
                    <option value="gain">Gain Weight</option>
                    <option value="maintain">Maintain Weight</option>
                    <option value="muscle">Build Muscle</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Body Metrics</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Age</label>
                    <input type="number" value={profileForm.age} onChange={e => setProfileForm(f => ({ ...f, age: Number(e.target.value) }))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400" placeholder="25" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1"><Scale className="w-3 h-3" /> Weight (kg)</label>
                    <input type="number" value={profileForm.weight} onChange={e => setProfileForm(f => ({ ...f, weight: Number(e.target.value) }))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400" placeholder="70" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1"><Ruler className="w-3 h-3" /> Height (cm)</label>
                    <input type="number" value={profileForm.height} onChange={e => setProfileForm(f => ({ ...f, height: Number(e.target.value) }))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400" placeholder="170" />
                  </div>
                </div>

                {bmi && (
                  <div className="bg-gray-50 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-500 mb-1">Your BMI</p>
                    <p className="text-3xl font-black text-gray-900">{bmi}</p>
                    {bmiCategory && <p className={`text-sm font-semibold mt-1 ${bmiCategory.color}`}>{bmiCategory.label}</p>}
                    <div className="relative h-3 bg-gradient-to-r from-blue-300 via-green-400 to-red-400 rounded-full mt-3">
                      <div
                        className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-gray-400 rounded-full shadow"
                        style={{ left: `${Math.min(95, Math.max(2, ((Number(bmi) - 15) / 25) * 100))}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>15</span><span>Underweight</span><span>Normal</span><span>Over</span><span>40</span>
                    </div>
                  </div>
                )}

                <button onClick={saveProfile} disabled={saving} className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
                  {saving ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</> : 'Save Changes'}
                </button>
              </div>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Target className="w-4 h-4 text-orange-500" /> Goal Summary</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                {[
                  { label: 'Goal', value: profileForm.goal.charAt(0).toUpperCase() + profileForm.goal.slice(1) + ' Weight', icon: '🎯' },
                  { label: 'BMI', value: bmi || 'N/A', icon: '📊' },
                  { label: 'Recipes Saved', value: recipes.length, icon: '🍽️' },
                  { label: 'Meals Logged', value: logs.length, icon: '📝' },
                ].map(s => (
                  <div key={s.label} className="bg-orange-50 rounded-xl p-4">
                    <div className="text-2xl mb-1">{s.icon}</div>
                    <p className="font-bold text-gray-900 text-sm">{s.value}</p>
                    <p className="text-xs text-gray-500">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4">Account Settings</h2>
            <div className="space-y-4 divide-y divide-gray-100">
              {[
                { label: 'Email Notifications', desc: 'Receive weekly nutrition summaries' },
                { label: 'Recipe Recommendations', desc: 'Get personalized recipe suggestions' },
                { label: 'Calorie Reminders', desc: 'Daily reminders to log your meals' },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{s.label}</p>
                    <p className="text-xs text-gray-500">{s.desc}</p>
                  </div>
                  <button className="w-10 h-5 bg-orange-500 rounded-full relative">
                    <span className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                  </button>
                </div>
              ))}
              <div className="pt-4">
                <button onClick={signOut} className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-sm font-semibold transition-colors">
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recipes Tab */}
        {activeTab === 'recipes' && (
          <div>
            <p className="text-sm text-gray-500 mb-4">{recipes.length} recipes saved</p>
            {recipes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
                <Heart className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400">No recipes saved yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {recipes.map(r => (
                  <div key={r.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group">
                    <div className="relative h-40 overflow-hidden">
                      <img src={getRecipeImage(r.name)} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      <div className="absolute top-2 right-2 flex gap-1">
                        <button onClick={() => toggleFavorite(r.id, r.is_favorite)} className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center hover:bg-white">
                          <Heart className={`w-3.5 h-3.5 ${r.is_favorite ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                        </button>
                        <button onClick={() => deleteRecipe(r.id)} className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center hover:bg-white">
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </div>
                    <div className="p-3">
                      <h3 className="font-semibold text-gray-900 text-sm line-clamp-1">{r.name}</h3>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500">
                        <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">{r.cuisine || 'General'}</span>
                        <span>{r.cook_time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Nutrition History</h2>
              <p className="text-xs text-gray-500 mt-0.5">Last 30 meal logs</p>
            </div>
            {logs.length === 0 ? (
              <div className="p-12 text-center">
                <Clock className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400">No meals logged yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Date', 'Meal', 'Type', 'Calories', 'Protein', 'Carbs', 'Fats'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {logs.map(log => (
                      <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-600">{log.logged_date}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">{log.meal_name}</td>
                        <td className="px-4 py-3"><span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full text-xs">{log.meal_type}</span></td>
                        <td className="px-4 py-3 font-semibold text-orange-500">{Math.round(log.calories)}</td>
                        <td className="px-4 py-3 text-blue-600">{Math.round(log.protein)}g</td>
                        <td className="px-4 py-3 text-green-600">{Math.round(log.carbs)}g</td>
                        <td className="px-4 py-3 text-yellow-600">{Math.round(log.fats)}g</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
