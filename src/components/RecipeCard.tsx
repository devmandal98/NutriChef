import { Clock, Flame, Leaf, Star } from 'lucide-react';
import { Recipe } from '../lib/supabase';

const FOOD_IMAGES = [
  'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1099680/pexels-photo-1099680.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/2097090/pexels-photo-2097090.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/769289/pexels-photo-769289.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
];

export function getRecipeImage(seed: string) {
  const idx = seed.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % FOOD_IMAGES.length;
  return FOOD_IMAGES[idx];
}

type Props = {
  recipe: Partial<Recipe> & { name: string };
  onClick?: () => void;
  onSave?: () => void;
  saved?: boolean;
};

export default function RecipeCard({ recipe, onClick, onSave, saved }: Props) {
  const isVeg = recipe.diet_type === 'Vegetarian' || recipe.diet_type === 'Vegan';
  const img = getRecipeImage(recipe.name);

  return (
    <div
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer group"
      onClick={onClick}
    >
      <div className="relative overflow-hidden h-48">
        <img
          src={img}
          alt={recipe.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex gap-2">
          {recipe.diet_type && (
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
              isVeg ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {isVeg ? <Leaf className="inline w-3 h-3 mr-1" /> : null}
              {recipe.diet_type}
            </span>
          )}
        </div>
        {recipe.nutrition_data && (
          <div className="absolute top-3 right-3 bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <Flame className="w-3 h-3" />
            {recipe.nutrition_data.calories} cal
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-base mb-1 line-clamp-1">{recipe.name}</h3>
        {recipe.description && (
          <p className="text-sm text-gray-500 line-clamp-2 mb-3">{recipe.description}</p>
        )}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-3">
            {recipe.cook_time && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {recipe.cook_time}
              </span>
            )}
            {recipe.cuisine && (
              <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">
                {recipe.cuisine}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-yellow-500">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span className="text-gray-600">4.5</span>
          </div>
        </div>
        {onSave && (
          <button
            onClick={(e) => { e.stopPropagation(); onSave(); }}
            className={`mt-3 w-full py-1.5 rounded-lg text-sm font-medium transition-colors ${
              saved
                ? 'bg-green-50 text-green-600 border border-green-200'
                : 'bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100'
            }`}
          >
            {saved ? 'Saved!' : 'Save Recipe'}
          </button>
        )}
      </div>
    </div>
  );
}
