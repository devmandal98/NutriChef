import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X, Sparkles, ChefHat, Clock, Users, AlertCircle, Bookmark, BarChart2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import { generateRecipe } from '../lib/gemini';
import { supabase, Recipe } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getRecipeImage } from '../components/RecipeCard';
import toast from 'react-hot-toast';

const DIET_TYPES = ['All', 'Vegetarian', 'Vegan', 'Keto', 'Gluten-Free'];
const CUISINES = ['All', 'Indian', 'Italian', 'Mexican', 'Chinese', 'Mediterranean', 'American'];
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const COOK_TIMES = ['Any', 'Under 15 min', '30 min', '1 hour'];

type GeneratedRecipe = Omit<Recipe, 'id' | 'user_id' | 'created_at'>;

export default function RecipeGenerator() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [diet, setDiet] = useState('All');
  const [cuisine, setCuisine] = useState('All');
  const [mealType, setMealType] = useState('Lunch');
  const [cookTime, setCookTime] = useState('Any');
  const [loading, setLoading] = useState(false);
  const [recipes, setRecipes] = useState<GeneratedRecipe[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    const q = params.get('q');
    if (q) {
      const parsed = q.split(',').map(s => s.trim()).filter(Boolean);
      setIngredients(parsed);
    }
  }, []);

  function addIngredient(val: string) {
    const trimmed = val.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients(prev => [...prev, trimmed]);
    }
    setInput('');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addIngredient(input);
    }
  }

  async function generate(count: number) {
    if (ingredients.length === 0) {
      toast.error('Add at least one ingredient!');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const results = await generateRecipe({ ingredients, dietType: diet, cuisine, mealType, cookTime, count });
      setRecipes(results);
      setActiveTab(0);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate recipe';
      setError(msg.includes('API_KEY') ? 'Gemini API key not configured. Add VITE_GEMINI_API_KEY to your .env file.' : msg);
    } finally {
      setLoading(false);
    }
  }

  async function saveRecipe(idx: number) {
    if (!user) { toast.error('Please login first'); return; }
    const r = recipes[idx];
    const { error } = await supabase.from('recipes').insert({
      user_id: user.id,
      name: r.name,
      description: r.description || '',
      ingredients: r.ingredients,
      instructions: r.instructions,
      cuisine: r.cuisine,
      diet_type: r.diet_type,
      meal_type: r.meal_type,
      cook_time: r.cook_time,
      servings: r.servings,
      difficulty: r.difficulty,
      nutrition_data: r.nutrition_data,
      tips: r.tips,
      is_favorite: false,
    });
    if (error) { toast.error('Failed to save recipe'); return; }
    setSavedIds(prev => new Set([...prev, idx]));
    toast.success('Recipe saved to your collection!');
  }

  const recipe = recipes[activeTab];

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-orange-500" /> AI Recipe Generator
          </h1>
          <p className="text-gray-500 text-sm mt-1">Enter your ingredients and let AI create personalized recipes for you</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left panel */}
          <div className="lg:col-span-2 space-y-5">
            {/* Ingredients */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3">Ingredients</h2>
              <div className="flex flex-wrap gap-2 mb-3 min-h-10">
                {ingredients.map(ing => (
                  <span key={ing} className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-700 text-sm px-3 py-1 rounded-full">
                    {ing}
                    <button onClick={() => setIngredients(prev => prev.filter(i => i !== ing))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type ingredient + Enter"
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-orange-400 transition-colors"
                />
                <button onClick={() => addIngredient(input)} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm transition-colors">
                  Add
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">Press Enter or comma to add each ingredient</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
              <h2 className="font-semibold text-gray-900">Filters</h2>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Diet Type</label>
                <div className="flex flex-wrap gap-2">
                  {DIET_TYPES.map(d => (
                    <button key={d} onClick={() => setDiet(d)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${diet === d ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 text-gray-600 hover:border-orange-300'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Cuisine</label>
                <div className="flex flex-wrap gap-2">
                  {CUISINES.map(c => (
                    <button key={c} onClick={() => setCuisine(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${cuisine === c ? 'bg-green-600 text-white border-green-600' : 'border-gray-200 text-gray-600 hover:border-green-300'}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Meal Type</label>
                <div className="flex flex-wrap gap-2">
                  {MEAL_TYPES.map(m => (
                    <button key={m} onClick={() => setMealType(m)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${mealType === m ? 'bg-blue-500 text-white border-blue-500' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Cook Time</label>
                <div className="flex flex-wrap gap-2">
                  {COOK_TIMES.map(t => (
                    <button key={t} onClick={() => setCookTime(t)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${cookTime === t ? 'bg-purple-500 text-white border-purple-500' : 'border-gray-200 text-gray-600 hover:border-purple-300'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Generate Buttons */}
            <div className="space-y-2">
              <button
                onClick={() => generate(1)}
                disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-orange-200"
              >
                {loading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4" />Generate Recipe</>}
              </button>
              <button
                onClick={() => generate(3)}
                disabled={loading}
                className="w-full bg-white hover:bg-orange-50 disabled:bg-gray-50 text-orange-600 py-3 rounded-xl font-semibold border-2 border-orange-200 flex items-center justify-center gap-2 transition-colors"
              >
                <ChefHat className="w-4 h-4" /> Generate 3 Variations
              </button>
            </div>
          </div>

          {/* Right panel */}
          <div className="lg:col-span-3">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {loading && (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
                <div className="w-16 h-16 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin mx-auto mb-4" />
                <p className="font-semibold text-gray-700">AI is crafting your recipe...</p>
                <p className="text-sm text-gray-400 mt-1">This may take a few seconds</p>
              </div>
            )}

            {!loading && recipes.length === 0 && (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
                <ChefHat className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-600 text-lg mb-2">Ready to Cook?</h3>
                <p className="text-gray-400 text-sm">Add your ingredients and click Generate Recipe to get started</p>
              </div>
            )}

            {!loading && recipe && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Tabs */}
                {recipes.length > 1 && (
                  <div className="flex border-b border-gray-100">
                    {recipes.map((r, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveTab(i)}
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === i ? 'text-orange-600 border-b-2 border-orange-500 bg-orange-50' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        Option {i + 1}
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative h-56 overflow-hidden">
                  <img src={getRecipeImage(recipe.name)} alt={recipe.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        recipe.difficulty === 'Easy' ? 'bg-green-500' : recipe.difficulty === 'Hard' ? 'bg-red-500' : 'bg-yellow-500'
                      } text-white`}>
                        {recipe.difficulty}
                      </span>
                      {recipe.diet_type && recipe.diet_type !== 'All' && (
                        <span className="bg-green-500 text-white px-2 py-0.5 rounded-full text-xs font-semibold">{recipe.diet_type}</span>
                      )}
                    </div>
                    <h2 className="text-white text-2xl font-bold">{recipe.name}</h2>
                    <p className="text-white/80 text-sm mt-0.5">{recipe.description}</p>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-6 text-sm text-gray-500 mb-5 pb-4 border-b border-gray-100">
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-orange-400" />{recipe.cook_time}</span>
                    <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-green-500" />{recipe.servings} servings</span>
                    {recipe.nutrition_data && (
                      <span className="flex items-center gap-1.5 text-orange-500 font-semibold">
                        🔥 {recipe.nutrition_data.calories} kcal
                      </span>
                    )}
                  </div>

                  {/* Nutrition quick view */}
                  {recipe.nutrition_data && (
                    <div className="grid grid-cols-4 gap-2 mb-5">
                      {[
                        { label: 'Protein', value: `${recipe.nutrition_data.protein}g`, color: 'bg-blue-50 text-blue-600' },
                        { label: 'Carbs', value: `${recipe.nutrition_data.carbs}g`, color: 'bg-green-50 text-green-600' },
                        { label: 'Fats', value: `${recipe.nutrition_data.fats}g`, color: 'bg-yellow-50 text-yellow-600' },
                        { label: 'Fiber', value: `${recipe.nutrition_data.fiber}g`, color: 'bg-orange-50 text-orange-600' },
                      ].map(n => (
                        <div key={n.label} className={`${n.color} rounded-xl p-2.5 text-center`}>
                          <p className="font-bold text-sm">{n.value}</p>
                          <p className="text-xs opacity-75">{n.label}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Ingredients */}
                  <div className="mb-5">
                    <h3 className="font-semibold text-gray-900 mb-3">Ingredients</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(recipe.ingredients as string[]).map((ing, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                          <span className="w-1.5 h-1.5 bg-orange-400 rounded-full flex-shrink-0" />
                          {ing}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="mb-5">
                    <h3 className="font-semibold text-gray-900 mb-3">Instructions</h3>
                    <div className="space-y-3">
                      {(recipe.instructions as string[]).map((step, i) => (
                        <div key={i} className="flex gap-3">
                          <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                            {i + 1}
                          </div>
                          <p className="text-sm text-gray-600 leading-relaxed">{step.replace(/^Step \d+:?\s*/i, '')}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {recipe.tips && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
                      <p className="text-sm font-semibold text-amber-700 mb-1">Pro Tip</p>
                      <p className="text-sm text-amber-600">{recipe.tips}</p>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => saveRecipe(activeTab)}
                      disabled={savedIds.has(activeTab)}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        savedIds.has(activeTab)
                          ? 'bg-green-50 text-green-600 border border-green-200'
                          : 'bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                      {savedIds.has(activeTab) ? 'Saved!' : 'Save Recipe'}
                    </button>
                    <button
                      onClick={() => window.location.href = '/nutrition'}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 transition-colors"
                    >
                      <BarChart2 className="w-4 h-4" /> Analyze Nutrition
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
