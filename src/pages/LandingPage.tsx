import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChefHat, Search, Sparkles, BarChart2, Filter, LayoutDashboard,
  ArrowRight, Star, CheckCircle, ChevronRight, Flame, Clock,
  Users, Leaf, Instagram, Twitter, Facebook, Play
} from 'lucide-react';

const FEATURED_RECIPES = [
  { name: 'Butter Chicken', cuisine: 'Indian', calories: 420, time: '35 min', veg: false, img: 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
  { name: 'Avocado Toast', cuisine: 'American', calories: 280, time: '10 min', veg: true, img: 'https://images.pexels.com/photos/1351238/pexels-photo-1351238.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
  { name: 'Pasta Carbonara', cuisine: 'Italian', calories: 540, time: '25 min', veg: false, img: 'https://images.pexels.com/photos/4518672/pexels-photo-4518672.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
  { name: 'Greek Salad', cuisine: 'Mediterranean', calories: 210, time: '15 min', veg: true, img: 'https://images.pexels.com/photos/1211887/pexels-photo-1211887.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
  { name: 'Tacos al Pastor', cuisine: 'Mexican', calories: 380, time: '40 min', veg: false, img: 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
  { name: 'Stir Fry Noodles', cuisine: 'Chinese', calories: 320, time: '20 min', veg: true, img: 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop' },
];

const CUISINES = [
  { name: 'Indian', img: 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-orange-400 to-red-500' },
  { name: 'Italian', img: 'https://images.pexels.com/photos/4518672/pexels-photo-4518672.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-green-400 to-teal-500' },
  { name: 'Mexican', img: 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-yellow-400 to-orange-500' },
  { name: 'Chinese', img: 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-red-400 to-pink-500' },
  { name: 'Mediterranean', img: 'https://images.pexels.com/photos/1211887/pexels-photo-1211887.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-blue-400 to-cyan-500' },
  { name: 'American', img: 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&fit=crop', color: 'from-purple-400 to-blue-500' },
];

const TESTIMONIALS = [
  { name: 'Sarah M.', role: 'Fitness Enthusiast', text: 'NutriChef completely changed how I meal plan. The AI recipes are spot on and the nutrition tracking keeps me on target!', rating: 5, avatar: 'SM' },
  { name: 'James K.', role: 'Home Cook', text: 'I never know what to cook with leftover ingredients. Now I just type them in and get amazing recipes instantly. Game changer!', rating: 5, avatar: 'JK' },
  { name: 'Priya R.', role: 'Nutritionist', text: 'I recommend NutriChef to all my clients. The nutrition analysis is surprisingly accurate and the UI is beautiful.', rating: 5, avatar: 'PR' },
];

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        let start = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
          start += increment;
          if (start >= target) { setCount(target); clearInterval(timer); }
          else setCount(Math.floor(start));
        }, 25);
      }
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  function handleSearch() {
    if (searchQuery.trim()) navigate(`/auth?redirect=generate&q=${encodeURIComponent(searchQuery)}`);
    else navigate('/auth');
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-orange-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <ChefHat className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">NutriChef</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-gray-600">
            <a href="#features" className="hover:text-orange-500 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-orange-500 transition-colors">How It Works</a>
            <a href="#cuisines" className="hover:text-orange-500 transition-colors">Cuisines</a>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/auth')} className="text-sm font-medium text-gray-700 hover:text-orange-500 transition-colors">Login</button>
            <button onClick={() => navigate('/auth?tab=signup')} className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-[#FFF8F0] to-green-50" />
        <div className="absolute top-20 right-0 w-96 h-96 bg-orange-200 rounded-full opacity-20 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-green-200 rounded-full opacity-20 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Recipe Generation
            </div>
            <h1 className="text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
              Cook Smarter.<br />
              <span className="text-orange-500">Eat Healthier.</span><br />
              Live Better.
            </h1>
            <p className="text-lg text-gray-600 mb-8 max-w-xl">
              Turn your ingredients into delicious, nutritious recipes with AI. Track your nutrition, discover new cuisines, and reach your health goals — all in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mb-8 max-w-xl">
              <div className="flex-1 flex items-center gap-3 bg-white border-2 border-orange-200 rounded-xl px-4 py-3 shadow-sm focus-within:border-orange-400 transition-colors">
                <Search className="w-5 h-5 text-orange-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="eggs, tomato, cheese..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="flex-1 outline-none text-gray-700 text-sm bg-transparent placeholder-gray-400"
                />
              </div>
              <button onClick={handleSearch} className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shadow-lg shadow-orange-200">
                Generate Recipe
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-6 justify-center lg:justify-start text-sm text-gray-500">
              {['10K+ Recipes', 'Free Forever', 'No Card Needed'].map(t => (
                <div key={t} className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  {t}
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-2 gap-3 max-w-md">
            {FEATURED_RECIPES.slice(0, 4).map((r, i) => (
              <div key={i} className={`relative rounded-2xl overflow-hidden shadow-md ${i === 0 ? 'row-span-2' : ''}`}>
                <img src={r.img} alt={r.name} className="w-full h-full object-cover" style={{ height: i === 0 ? '280px' : '130px' }} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                  <div>
                    <p className="text-white font-semibold text-sm">{r.name}</p>
                    <p className="text-white/80 text-xs">{r.calories} cal</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-white border-y border-orange-100">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: 50000, suffix: '+', label: 'Recipes Generated' },
            { value: 12000, suffix: '+', label: 'Happy Users' },
            { value: 25, suffix: '+', label: 'Cuisines' },
            { value: 98, suffix: '%', label: 'Satisfaction Rate' },
          ].map(s => (
            <div key={s.label}>
              <div className="text-3xl font-extrabold text-orange-500 mb-1">
                <AnimatedCounter target={s.value} suffix={s.suffix} />
              </div>
              <div className="text-sm text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Recipes */}
      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Featured Recipes of the Day</h2>
            <p className="text-gray-500 mt-1">Handpicked by our AI for today</p>
          </div>
          <button onClick={() => navigate('/auth')} className="text-orange-500 hover:text-orange-600 font-medium flex items-center gap-1 text-sm">
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          {FEATURED_RECIPES.map((r, i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-all group cursor-pointer" onClick={() => navigate('/auth')}>
              <div className="relative h-44 overflow-hidden">
                <img src={r.img} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  <Flame className="w-3 h-3" />{r.calories}
                </div>
                <div className={`absolute top-2 left-2 text-xs px-2 py-1 rounded-full font-medium ${r.veg ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {r.veg ? <Leaf className="inline w-3 h-3 mr-1" /> : null}{r.veg ? 'Veg' : 'Non-Veg'}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-900">{r.name}</h3>
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">{r.cuisine}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{r.time}</span>
                  <div className="flex text-yellow-400">{'★★★★★'.slice(0, 5)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Why NutriChef?</h2>
            <p className="text-gray-500 max-w-xl mx-auto">Everything you need to cook smarter and eat healthier in one beautiful platform.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Sparkles, title: 'AI Recipes', desc: 'Google Gemini generates personalized recipes from your ingredients in seconds.', color: 'bg-orange-50 text-orange-500' },
              { icon: BarChart2, title: 'Nutrition Tracking', desc: 'Detailed macro and micronutrient analysis with daily goal tracking.', color: 'bg-green-50 text-green-600' },
              { icon: Filter, title: 'Diet Filters', desc: 'Vegetarian, Vegan, Keto, Gluten-Free — recipes that fit your lifestyle.', color: 'bg-blue-50 text-blue-500' },
              { icon: LayoutDashboard, title: 'Personal Dashboard', desc: 'Your health journey at a glance — streaks, history, and progress charts.', color: 'bg-purple-50 text-purple-500' },
            ].map(f => (
              <div key={f.title} className="p-6 rounded-2xl border border-gray-100 hover:shadow-md transition-all bg-[#FFF8F0]">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
          <p className="text-gray-500">Three simple steps to your perfect meal</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: '01', icon: Search, title: 'Enter Ingredients', desc: "Type what's in your fridge or pantry. Add as many ingredients as you like.", color: 'bg-orange-500' },
            { step: '02', icon: Sparkles, title: 'AI Generates Recipe', desc: 'Our Gemini AI crafts a personalized recipe with step-by-step instructions.', color: 'bg-green-600' },
            { step: '03', icon: BarChart2, title: 'Track Nutrition', desc: 'Log your meals and track macros against your personalized daily goals.', color: 'bg-blue-500' },
          ].map((s, i) => (
            <div key={i} className="relative flex flex-col items-center text-center p-8 bg-white rounded-2xl border border-gray-100 shadow-sm">
              {i < 2 && <div className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-0.5 bg-orange-200 z-10" />}
              <div className={`w-14 h-14 ${s.color} rounded-2xl flex items-center justify-center mb-4 shadow-lg`}>
                <s.icon className="w-7 h-7 text-white" />
              </div>
              <span className="text-5xl font-black text-gray-100 absolute top-4 right-6">{s.step}</span>
              <h3 className="font-bold text-gray-900 text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-gray-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cuisines */}
      <section id="cuisines" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Popular Cuisines</h2>
            <p className="text-gray-500">Explore flavors from around the world</p>
          </div>
          <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide">
            {CUISINES.map(c => (
              <div key={c.name} className="flex-shrink-0 group cursor-pointer" onClick={() => navigate('/auth')}>
                <div className="relative w-36 h-36 rounded-2xl overflow-hidden shadow-md group-hover:shadow-xl transition-all">
                  <img src={c.img} alt={c.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                  <div className={`absolute inset-0 bg-gradient-to-t ${c.color} opacity-60`} />
                  <div className="absolute inset-0 flex items-end justify-center pb-3">
                    <span className="text-white font-bold text-sm">{c.name}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">What Our Users Say</h2>
          <p className="text-gray-500">Join thousands of happy cooks</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map(t => (
            <div key={t.name} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex text-yellow-400 mb-4">{'★'.repeat(t.rating)}</div>
              <p className="text-gray-600 text-sm leading-relaxed mb-5">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-green-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {t.avatar}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-orange-500 to-orange-600">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to Cook Smarter?</h2>
          <p className="text-orange-100 text-lg mb-8">Join over 12,000 users who are already eating healthier with NutriChef.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/auth?tab=signup')} className="bg-white text-orange-600 font-semibold px-8 py-3.5 rounded-xl hover:bg-orange-50 transition-colors shadow-lg">
              Get Started Free
            </button>
            <button onClick={() => navigate('/auth')} className="border-2 border-white text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors flex items-center gap-2 justify-center">
              <Play className="w-4 h-4" /> See How It Works
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 bg-orange-500 rounded-lg flex items-center justify-center">
                  <ChefHat className="w-4 h-4 text-white" />
                </div>
                <span className="text-white font-bold">NutriChef</span>
              </div>
              <p className="text-sm leading-relaxed">AI-powered recipe generation and nutrition tracking for a healthier you.</p>
              <div className="flex gap-3 mt-4">
                {[Twitter, Instagram, Facebook].map((Icon, i) => (
                  <button key={i} className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
            {[
              { title: 'Product', links: ['Features', 'Pricing', 'Changelog', 'Roadmap'] },
              { title: 'Company', links: ['About', 'Blog', 'Careers', 'Press'] },
              { title: 'Legal', links: ['Privacy', 'Terms', 'Cookie Policy', 'Licenses'] },
            ].map(col => (
              <div key={col.title}>
                <h4 className="text-white font-semibold mb-4">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map(l => (
                    <li key={l}><a href="#" className="text-sm hover:text-orange-400 transition-colors">{l}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
            <p>© 2026 NutriChef. All rights reserved.</p>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-green-500" />
              <span>12,000+ active users</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
