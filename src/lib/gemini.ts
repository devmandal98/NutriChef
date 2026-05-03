const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

async function generateContent(prompt: string): Promise<string> {
  const response = await fetch(`${BASE_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Gemini API error');
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

export async function generateRecipe(params: {
  ingredients: string[];
  dietType: string;
  cuisine: string;
  mealType: string;
  cookTime: string;
  count?: number;
}) {
  const { ingredients, dietType, cuisine, mealType, cookTime, count = 1 } = params;
  const prompt = `Generate ${count} unique recipe${count > 1 ? 's' : ''} using these ingredients: ${ingredients.join(', ')}.
${dietType !== 'All' ? `Diet type: ${dietType}` : ''}
${cuisine !== 'All' ? `Cuisine: ${cuisine}` : ''}
${mealType ? `Meal type: ${mealType}` : ''}
${cookTime !== 'Any' ? `Cook time: ${cookTime}` : ''}

Return ONLY a valid JSON array (no markdown, no explanation) with ${count} recipe object(s) in this exact format:
[{
  "name": "Recipe Name",
  "description": "Brief description",
  "ingredients": ["ingredient 1 with amount", "ingredient 2 with amount"],
  "instructions": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "cuisine": "cuisine type",
  "diet_type": "diet type",
  "meal_type": "meal type",
  "cook_time": "X minutes",
  "servings": 2,
  "difficulty": "Easy|Medium|Hard",
  "tips": "Helpful cooking tip",
  "nutrition_data": {
    "calories": 350,
    "protein": 25,
    "carbs": 40,
    "fats": 12,
    "fiber": 5,
    "sugar": 8,
    "sodium": 420
  }
}]`;

  const raw = await generateContent(prompt);
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

export async function analyzeNutrition(recipeText: string) {
  const prompt = `Analyze the nutrition of this recipe and return ONLY a valid JSON object (no markdown):
${recipeText}

{
  "calories": 350,
  "protein": 25,
  "carbs": 40,
  "fats": 12,
  "fiber": 5,
  "sugar": 8,
  "sodium": 420,
  "vitamins": { "A": 15, "C": 30, "D": 5, "B12": 10 },
  "minerals": { "Iron": 20, "Calcium": 15, "Potassium": 25 },
  "grade": "A",
  "health_summary": "This recipe is nutritious because...",
  "per_serving": true
}`;

  const raw = await generateContent(prompt);
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

export async function chatWithNutritionist(
  messages: { role: string; content: string }[]
) {
  const systemPrompt = `You are NutriBot, a professional nutritionist and chef with 20 years of experience.
You provide expert advice on nutrition, healthy eating, meal planning, diet tips, and recipes.
Be friendly, concise, and always back your advice with nutritional science.
Keep responses under 300 words unless asked for a meal plan.`;

  const conversationPrompt = `${systemPrompt}

Conversation history:
${messages.slice(0, -1).map(m => `${m.role === 'user' ? 'User' : 'NutriBot'}: ${m.content}`).join('\n')}

User: ${messages[messages.length - 1].content}

NutriBot:`;

  return await generateContent(conversationPrompt);
}
