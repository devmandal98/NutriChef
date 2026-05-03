import { useState, useEffect, useRef } from 'react';
import { Send, Trash2, ChefHat, User, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import { chatWithNutritionist } from '../lib/gemini';
import { supabase, ChatMessage } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const QUICK_QUESTIONS = [
  'What should I eat for weight loss?',
  'Is paneer healthy?',
  'Give me a 7-day meal plan',
  'Best foods for muscle gain?',
  'How many calories should I eat daily?',
  'What are high protein vegetarian foods?',
];

export default function Chatbot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (user) loadHistory();
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function loadHistory() {
    const { data } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: true })
      .limit(50);
    if (data) setMessages(data as ChatMessage[]);
    setHistoryLoaded(true);
  }

  async function sendMessage(text?: string) {
    const content = (text || input).trim();
    if (!content) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      user_id: user!.id,
      message: content,
      role: 'user',
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      await supabase.from('chat_history').insert({ user_id: user!.id, message: content, role: 'user' });

      const history = [...messages, userMsg].map(m => ({ role: m.role, content: m.message }));
      const reply = await chatWithNutritionist(history);

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        user_id: user!.id,
        message: reply,
        role: 'assistant',
        created_at: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMsg]);
      await supabase.from('chat_history').insert({ user_id: user!.id, message: reply, role: 'assistant' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to get response';
      toast.error(msg.includes('API_KEY') ? 'Add VITE_GEMINI_API_KEY to your .env file.' : msg);
      setMessages(prev => prev.filter(m => m.id !== userMsg.id));
    } finally {
      setLoading(false);
    }
  }

  async function clearHistory() {
    if (!confirm('Clear all chat history?')) return;
    await supabase.from('chat_history').delete().eq('user_id', user!.id);
    setMessages([]);
    toast.success('Chat history cleared');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex flex-col">
      <Navbar />

      <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-green-600 rounded-xl flex items-center justify-center">
              <ChefHat className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">NutriBot</h2>
              <div className="flex items-center gap-1.5 text-xs text-green-600">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                AI Nutritionist • Online
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 hidden sm:block">Powered by Gemini AI</span>
            {messages.length > 0 && (
              <button onClick={clearHistory} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Clear history">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col" style={{ minHeight: '500px' }}>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Welcome */}
            {historyLoaded && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-green-100 rounded-2xl flex items-center justify-center mb-4">
                  <Sparkles className="w-8 h-8 text-orange-500" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg mb-2">Hello! I'm NutriBot</h3>
                <p className="text-gray-500 text-sm max-w-xs mb-6">
                  Your personal AI nutritionist. Ask me anything about food, nutrition, meal plans, or healthy living!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                  {QUICK_QUESTIONS.map(q => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="text-left text-sm bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 px-3 py-2.5 rounded-xl transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map(msg => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-orange-400 to-orange-600'
                    : 'bg-gradient-to-br from-green-400 to-green-600'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <ChefHat className="w-4 h-4 text-white" />}
                </div>
                <div className={`max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-orange-500 text-white rounded-tr-sm'
                      : 'bg-gray-50 text-gray-700 border border-gray-100 rounded-tl-sm'
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.message}</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1 px-1">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <ChefHat className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-50 border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick questions when has messages */}
          {messages.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-100 flex gap-2 overflow-x-auto">
              {QUICK_QUESTIONS.slice(0, 3).map(q => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="flex-shrink-0 text-xs bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 px-3 py-1.5 rounded-full transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-4 border-t border-gray-100">
            <div className="flex gap-3">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about nutrition, recipes, meal plans..."
                rows={1}
                className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-orange-400 transition-colors resize-none"
                style={{ maxHeight: '120px', overflowY: 'auto' }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
                className="w-10 h-10 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-200 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0 self-end"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Press Enter to send, Shift+Enter for new line</p>
          </div>
        </div>
      </div>
    </div>
  );
}
