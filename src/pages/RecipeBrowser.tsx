import { useState, useEffect } from 'react';
import { Search, Filter, X, Clock, Flame, Star, Heart, Share2, ChevronDown } from 'lucide-react';
import Navbar from '../components/Navbar';
import { supabase, Recipe } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getRecipeImage } from '../components/RecipeCard';
import { RecipeCardSkeleton } from '../components/LoadingSkeleton';
import toast from 'react-hot-toast';

const STATIC_RECIPES: Partial<Recipe>[] = [
  { id: 's1', name: 'Butter Chicken Masala', cuisine: 'Indian', diet_type: 'Non-Veg', cook_time: '40 min', nutrition_data: { calories: 420, protein: 32, carbs: 18, fats: 24, fiber: 3, sugar: 6, sodium: 580 }, difficulty: 'Medium', servings: 4, description: 'Rich, creamy tomato-based curry with tender chicken pieces' },
  { id: 's2', name: 'Spaghetti Carbonara', cuisine: 'Italian', diet_type: 'Non-Veg', cook_time: '25 min', nutrition_data: { calories: 540, protein: 24, carbs: 62, fats: 22, fiber: 3, sugar: 4, sodium: 490 }, difficulty: 'Medium', servings: 2, description: 'Classic Roman pasta with eggs, pecorino, guanciale' },
  { id: 's3', name: 'Avocado Toast', cuisine: 'American', diet_type: 'Vegan', cook_time: '10 min', nutrition_data: { calories: 280, protein: 8, carbs: 32, fats: 14, fiber: 8, sugar: 2, sodium: 320 }, difficulty: 'Easy', servings: 1, description: 'Creamy avocado on toasted sourdough with microgreens' },
  { id: 's4', name: 'Greek Salad', cuisine: 'Mediterranean', diet_type: 'Vegetarian', cook_time: '15 min', nutrition_data: { calories: 210, protein: 7, carbs: 14, fats: 16, fiber: 3, sugar: 8, sodium: 480 }, difficulty: 'Easy', servings: 2, description: 'Fresh veggies, olives, and feta with herby dressing' },
  { id: 's5', name: 'Chicken Tacos', cuisine: 'Mexican', diet_type: 'Non-Veg', cook_time: '30 min', nutrition_data: { calories: 380, protein: 28, carbs: 36, fats: 12, fiber: 4, sugar: 3, sodium: 620 }, difficulty: 'Easy', servings: 3, description: 'Spicy seasoned chicken in warm tortillas with salsa' },
  { id: 's6', name: 'Vegetable Stir Fry', cuisine: 'Chinese', diet_type: 'Vegan', cook_time: '20 min', nutrition_data: { calories: 240, protein: 8, carbs: 38, fats: 7, fiber: 6, sugar: 9, sodium: 740 }, difficulty: 'Easy', servings: 2, description: 'Colorful stir-fried vegetables in savory sauce' },
  { id: 's7', name: 'Overnight Oats', cuisine: 'American', diet_type: 'Vegan', cook_time: '5 min', nutrition_data: { calories: 320, protein: 12, carbs: 54, fats: 8, fiber: 6, sugar: 16, sodium: 140 }, difficulty: 'Easy', servings: 1, description: 'Creamy oats with berries and honey, prep the night before' },
  { id: 's8', name: 'Palak Paneer', cuisine: 'Indian', diet_type: 'Vegetarian', cook_time: '35 min', nutrition_data: { calories: 340, protein: 18, carbs: 16, fats: 22, fiber: 4, sugar: 5, sodium: 420 }, difficulty: 'Medium', servings: 3, description: 'Creamy spinach curry with soft paneer cubes' },
  { id: 's9', name: 'Shakshuka', cuisine: 'Mediterranean', diet_type: 'Vegetarian', cook_time: '25 min', nutrition_data: { calories: 290, protein: 16, carbs: 22, fats: 16, fiber: 4, sugar: 10, sodium: 560 }, difficulty: 'Easy', servings: 2, description: 'Eggs poached in spiced tomato and pepper sauce' },
  { id: 's10', name: 'Beef Tacos al Pastor', cuisine: 'Mexican', diet_type: 'Non-Veg', cook_time: '45 min', nutrition_data: { calories: 460, protein: 35, carbs: 42, fats: 16, fiber: 5, sugar: 4, sodium: 680 }, difficulty: 'Medium', servings: 4, description: 'Marinated pork in corn tortillas with pineapple salsa' },
  { id: 's11', name: 'Pesto Pasta', cuisine: 'Italian', diet_type: 'Vegetarian', cook_time: '20 min', nutrition_data: { calories: 480, protein: 14, carbs: 58, fats: 22, fiber: 3, sugar: 3, sodium: 380 }, difficulty: 'Easy', servings: 2, description: 'Linguine tossed with basil pesto and parmesan' },
  { id: 's12', name: 'Miso Ramen', cuisine: 'Chinese', diet_type: 'Non-Veg', cook_time: '1 hour', nutrition_data: { calories: 520, protein: 26, carbs: 68, fats: 14, fiber: 4, sugar: 6, sodium: 1200 }, difficulty: 'Hard', servings: 2, description: 'Rich miso broth with noodles, egg, and toppings' },
];

export default function RecipeBrowser() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [filterCuisine, setFilterCuisine] = useState('All');
  const [filterDiet, setFilterDiet] = useState('All');
  const [filterTime, setFilterTime] = useState('All');
  const [filterCals, setFilterCals] = useState(2000);
  const [selectedRecipe, setSelectedRecipe] = useState<Partial<Recipe> | null>(null);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (user) loadSaved();
  }, [user]);

  async function loadSaved() {
    setLoading(true);
    const { data } = await supabase.from('recipes').select('*').eq('user_id', user!.id);
    if (data) setSavedRecipes(data as Recipe[]);
    setLoading(false);
  }

  const allRecipes = [...STATIC_RECIPES, ...savedRecipes.map(r => ({ ...r, id: r.id }))];
  const savedIds = new Set(savedRecipes.map(r => r.id));

  const filtered = allRecipes.filter(r => {
    const matchSearch = !search || r.name?.toLowerCase().includes(search.toLowerCase());
    const matchCuisine = filterCuisine === 'All' || r.cuisine === filterCuisine;
    const matchDiet = filterDiet === 'All' || r.diet_type?.includes(filterDiet);
    const matchCals = !r.nutrition_data || r.nutrition_data.calories <= filterCals;
    return matchSearch && matchCuisine && matchDiet && matchCals;
  });

  async function toggleFavorite(recipe: Partial<Recipe>) {
    if (!user) { toast.error('Please login'); return; }
    if (savedIds.has(recipe.id!)) {
      const { error } = await supabase.from('recipes').update({ is_favorite: true }).eq('id', recipe.id);
      if (!error) toast.success('Marked as favorite!');
    } else {
      const { error } = await supabase.from('recipes').insert({
        user_id: user.id, name: recipe.name!, description: recipe.description || '',
        ingredients: recipe.ingredients || [], instructions: recipe.instructions || [],
        cuisine: recipe.cuisine || '', diet_type: recipe.diet_type || '',
        meal_type: recipe.meal_type || '', cook_time: recipe.cook_time || '',
        servings: recipe.servings || 2, difficulty: recipe.difficulty || 'Medium',
        nutrition_data: recipe.nutrition_data || {}, is_favorite: true,
      });
      if (!error) { toast.success('Saved to favorites!'); await loadSaved(); }
      else toast.error('Failed to save');
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Recipe Browser</h1>
          <p className="text-gray-500 text-sm mt-1">Discover and save recipes from around the world</p>
        </div>

        {/* Search + Filter Bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-2.5 focus-within:border-orange-400 transition-colors shadow-sm">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search recipes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 outline-none text-sm text-gray-700 bg-transparent"
            />
            {search && <button onClick={() => setSearch('')}><X className="w-4 h-4 text-gray-400" /></button>}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 hover:border-orange-300 transition-colors shadow-sm"
          >
            <Filter className="w-4 h-4" /> Filters <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Cuisine</label>
                <div className="flex flex-wrap gap-2">
                  {['All', 'Indian', 'Italian', 'Mexican', 'Chinese', 'Mediterranean', 'American'].map(c => (
                    <button key={c} onClick={() => setFilterCuisine(c)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${filterCuisine === c ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 text-gray-600 hover:border-orange-200'}`}>{c}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Diet</label>
                <div className="flex flex-wrap gap-2">
                  {['All', 'Vegetarian', 'Vegan', 'Non-Veg', 'Keto'].map(d => (
                    <button key={d} onClick={() => setFilterDiet(d)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${filterDiet === d ? 'bg-green-600 text-white border-green-600' : 'border-gray-200 text-gray-600 hover:border-green-200'}`}>{d}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Max Calories: {filterCals}</label>
                <input type="range" min={200} max={2000} value={filterCals} onChange={e => setFilterCals(Number(e.target.value))} className="w-full accent-orange-500" />
                <div className="flex justify-between text-xs text-gray-400 mt-1"><span>200</span><span>2000</span></div>
              </div>
            </div>
          </div>
        )}

        <p className="text-sm text-gray-500 mb-4">{filtered.length} recipes found</p>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array(8).fill(0).map((_, i) => <RecipeCardSkeleton key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map(r => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group cursor-pointer"
                onClick={() => setSelectedRecipe(r)}
              >
                <div className="relative h-44 overflow-hidden">
                  <img src={getRecipeImage(r.name!)} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <Flame className="w-3 h-3" />{r.nutrition_data?.calories}
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); toggleFavorite(r); }}
                    className="absolute top-2 left-2 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <Heart className={`w-3.5 h-3.5 ${savedIds.has(r.id!) ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                  </button>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-1">{r.name}</h3>
                  <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                    <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">{r.cuisine}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{r.cook_time}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {Array(5).fill(0).map((_, i) => <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />)}
                    <span className="text-xs text-gray-400 ml-1">4.5</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recipe Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedRecipe(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="relative h-56 overflow-hidden rounded-t-2xl">
              <img src={getRecipeImage(selectedRecipe.name!)} alt={selectedRecipe.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <button onClick={() => setSelectedRecipe(null)} className="absolute top-3 right-3 w-8 h-8 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white hover:bg-white/30">
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h2 className="text-white text-2xl font-bold">{selectedRecipe.name}</h2>
                <p className="text-white/80 text-sm">{selectedRecipe.description}</p>
              </div>
            </div>

            <div className="p-5">
              <div className="flex gap-4 text-sm text-gray-600 mb-5">
                <span className="flex items-center gap-1.5 bg-orange-50 text-orange-600 px-3 py-1 rounded-full"><Clock className="w-3.5 h-3.5" />{selectedRecipe.cook_time}</span>
                <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full">{selectedRecipe.diet_type}</span>
                {selectedRecipe.difficulty && <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full">{selectedRecipe.difficulty}</span>}
              </div>

              {selectedRecipe.nutrition_data && (
                <div className="grid grid-cols-4 gap-3 mb-5">
                  {[
                    { label: 'Calories', value: `${selectedRecipe.nutrition_data.calories} kcal`, color: 'bg-orange-50 text-orange-600' },
                    { label: 'Protein', value: `${selectedRecipe.nutrition_data.protein}g`, color: 'bg-blue-50 text-blue-600' },
                    { label: 'Carbs', value: `${selectedRecipe.nutrition_data.carbs}g`, color: 'bg-green-50 text-green-600' },
                    { label: 'Fats', value: `${selectedRecipe.nutrition_data.fats}g`, color: 'bg-yellow-50 text-yellow-600' },
                  ].map(n => (
                    <div key={n.label} className={`${n.color} rounded-xl p-2.5 text-center`}>
                      <p className="font-bold text-sm">{n.value}</p>
                      <p className="text-xs opacity-75">{n.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {selectedRecipe.ingredients && Array.isArray(selectedRecipe.ingredients) && selectedRecipe.ingredients.length > 0 && (
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">Ingredients</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(selectedRecipe.ingredients as string[]).map((ing, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5">
                        <span className="w-1.5 h-1.5 bg-orange-400 rounded-full" />{ing}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedRecipe.instructions && Array.isArray(selectedRecipe.instructions) && selectedRecipe.instructions.length > 0 && (
                <div className="mb-5">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">Instructions</h3>
                  <div className="space-y-2">
                    {(selectedRecipe.instructions as string[]).map((step, i) => (
                      <div key={i} className="flex gap-3 text-sm">
                        <div className="w-5 h-5 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</div>
                        <p className="text-gray-600">{step.replace(/^Step \d+:?\s*/i, '')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => { toggleFavorite(selectedRecipe); }} className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
                  <Heart className="w-4 h-4" /> Save Recipe
                </button>
                <button
                  onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }}
                  className="flex-1 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Share2 className="w-4 h-4" /> Share
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
