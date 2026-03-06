import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Lightbulb, 
  Plus, 
  Search, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  PenTool, 
  Youtube, 
  BookOpen, 
  Twitter, 
  Video,
  Sparkles,
  X,
  Tag as TagIcon,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { Idea, Stats } from './types';

const PLATFORMS = ['YouTube', 'Blog', 'TikTok', 'Twitter', 'Other'] as const;
const STATUSES = ['Idea', 'Researching', 'Creating', 'Published'] as const;

const PlatformIcon = ({ platform }: { platform: string }) => {
  switch (platform) {
    case 'YouTube': return <Youtube className="w-4 h-4" />;
    case 'Blog': return <BookOpen className="w-4 h-4" />;
    case 'Twitter': return <Twitter className="w-4 h-4" />;
    case 'TikTok': return <Video className="w-4 h-4" />;
    default: return <Lightbulb className="w-4 h-4" />;
  }
};

const StatusBadge = ({ status }: { status: string }) => {
  const colors = {
    Idea: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    Researching: 'bg-blue-50 text-blue-600 border-blue-100',
    Creating: 'bg-amber-50 text-amber-600 border-amber-100',
    Published: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${colors[status as keyof typeof colors]}`}>
      {status}
    </span>
  );
};

export default function App() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, inProgress: 0, published: 0 });
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [topic, setTopic] = useState('');
  const [generatedIdeas, setGeneratedIdeas] = useState<string[]>([]);
  const [newIdea, setNewIdea] = useState<Partial<Idea>>({
    title: '',
    platform: 'YouTube',
    status: 'Idea',
    notes: '',
    tags: ''
  });

  const fetchIdeas = async () => {
    const res = await fetch('/api/ideas');
    const data = await res.json();
    setIdeas(data);
  };

  const fetchStats = async () => {
    const res = await fetch('/api/stats');
    const data = await res.json();
    setStats(data);
  };

  useEffect(() => {
    fetchIdeas();
    fetchStats();
  }, []);

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIdea.title) return;
    
    await fetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newIdea),
    });
    
    setNewIdea({ title: '', platform: 'YouTube', status: 'Idea', notes: '', tags: '' });
    setIsAdding(false);
    fetchIdeas();
    fetchStats();
  };

  const handleDeleteIdea = async (id: number) => {
    await fetch(`/api/ideas/${id}`, { method: 'DELETE' });
    fetchIdeas();
    fetchStats();
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    const idea = ideas.find(i => i.id === id);
    if (!idea) return;
    
    await fetch(`/api/ideas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...idea, status }),
    });
    fetchIdeas();
    fetchStats();
  };

  const generateIdeas = async () => {
    if (!topic) return;
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate 5 creative content ideas for the topic: "${topic}". Return them as a simple list of titles.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      
      const result = JSON.parse(response.text || '[]');
      setGeneratedIdeas(result);
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredIdeas = ideas.filter(idea => 
    idea.title.toLowerCase().includes(search.toLowerCase()) ||
    idea.tags.toLowerCase().includes(search.toLowerCase()) ||
    idea.platform.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-zinc-900 font-sans selection:bg-indigo-100">
      {/* Sidebar / Nav */}
      <nav className="fixed left-0 top-0 h-full w-64 bg-white border-r border-zinc-200 p-6 hidden lg:block">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">IdeaTracker</h1>
        </div>

        <div className="space-y-1">
          <button className="w-full flex items-center gap-3 px-3 py-2 text-indigo-600 bg-indigo-50 rounded-lg font-medium">
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 text-zinc-500 hover:bg-zinc-50 rounded-lg font-medium transition-colors">
            <Sparkles className="w-4 h-4" />
            AI Generator
          </button>
        </div>

        <div className="mt-10">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-4 px-3">Platforms</p>
          <div className="space-y-1">
            {PLATFORMS.map(p => (
              <button key={p} onClick={() => setSearch(p)} className="w-full flex items-center gap-3 px-3 py-2 text-zinc-500 hover:bg-zinc-50 rounded-lg font-medium transition-colors">
                <PlatformIcon platform={p} />
                {p}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="lg:ml-64 p-8 max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-1 italic serif">Content Dashboard</h2>
            <p className="text-zinc-500">Manage and grow your creative pipeline.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4" />
              New Idea
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {[
            { label: 'Total Ideas', value: stats.total, icon: Lightbulb, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'In Progress', value: stats.inProgress, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Published', value: stats.published, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map((stat, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={stat.label} 
              className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2 rounded-lg ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Stats</span>
              </div>
              <p className="text-zinc-500 text-sm font-medium mb-1">{stat.label}</p>
              <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Main Grid: List + Generator */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Idea List */}
          <div className="xl:col-span-2 space-y-6">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-zinc-200 shadow-sm">
              <div className="flex items-center gap-3 flex-1">
                <Search className="w-4 h-4 text-zinc-400" />
                <input 
                  type="text" 
                  placeholder="Search ideas, tags, or platforms..." 
                  className="w-full bg-transparent border-none focus:ring-0 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              {search && (
                <button onClick={() => setSearch('')} className="p-1 hover:bg-zinc-100 rounded-md">
                  <X className="w-4 h-4 text-zinc-400" />
                </button>
              )}
            </div>

            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredIdeas.map((idea) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={idea.id}
                    className="group bg-white p-5 rounded-xl border border-zinc-200 shadow-sm hover:border-indigo-200 transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 bg-zinc-50 rounded text-zinc-500">
                            <PlatformIcon platform={idea.platform} />
                          </div>
                          <StatusBadge status={idea.status} />
                        </div>
                        <h3 className="font-bold text-lg leading-tight mb-2 group-hover:text-indigo-600 transition-colors">
                          {idea.title}
                        </h3>
                        {idea.notes && (
                          <p className="text-zinc-500 text-sm line-clamp-2 mb-3">{idea.notes}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {idea.tags.split(',').filter(Boolean).map(tag => (
                            <span key={tag} className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-50 px-2 py-0.5 rounded border border-zinc-100">
                              <TagIcon className="w-2.5 h-2.5" />
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <select 
                            value={idea.status}
                            onChange={(e) => handleUpdateStatus(idea.id, e.target.value)}
                            className="text-xs bg-zinc-50 border-zinc-200 rounded-md py-1 px-2 focus:ring-indigo-500"
                          >
                            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <button 
                            onClick={() => handleDeleteIdea(idea.id)}
                            className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-400 font-medium">
                          {new Date(idea.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {filteredIdeas.length === 0 && (
                <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-zinc-300">
                  <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-6 h-6 text-zinc-300" />
                  </div>
                  <p className="text-zinc-500 font-medium">No ideas found matching your search.</p>
                  <button onClick={() => setIsAdding(true)} className="mt-4 text-indigo-600 font-bold text-sm hover:underline">
                    Create your first idea
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* AI Generator Panel */}
          <div className="space-y-6">
            <div className="bg-zinc-900 text-white p-6 rounded-2xl shadow-xl overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 blur-3xl rounded-full -mr-16 -mt-16" />
              
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-indigo-500 rounded-lg">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-lg tracking-tight">AI Idea Generator</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Target Topic</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Cybersecurity, Cooking, AI..." 
                    className="w-full bg-zinc-800 border-zinc-700 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>
                <button 
                  onClick={generateIdeas}
                  disabled={isGenerating || !topic}
                  className="w-full bg-white text-zinc-900 py-3 rounded-xl font-bold text-sm hover:bg-zinc-100 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Ideas
                    </>
                  )}
                </button>
              </div>

              <div className="mt-8 space-y-3">
                <AnimatePresence>
                  {generatedIdeas.map((idea, i) => (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      key={i}
                      className="group flex items-center justify-between gap-3 p-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50 hover:border-indigo-500/50 transition-all cursor-pointer"
                      onClick={() => {
                        setNewIdea({ ...newIdea, title: idea });
                        setIsAdding(true);
                      }}
                    >
                      <p className="text-xs font-medium text-zinc-300 line-clamp-2">{idea}</p>
                      <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors flex-shrink-0" />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
              <h4 className="font-bold text-sm mb-4">Quick Tips</h4>
              <ul className="space-y-3">
                <li className="flex gap-3 text-xs text-zinc-500">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1 flex-shrink-0" />
                  Use specific topics for better AI results.
                </li>
                <li className="flex gap-3 text-xs text-zinc-500">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1 flex-shrink-0" />
                  Organize by platform to see where you're lacking content.
                </li>
                <li className="flex gap-3 text-xs text-zinc-500">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1 flex-shrink-0" />
                  Update status regularly to track your progress.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Add Idea Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold tracking-tight italic serif">New Content Idea</h3>
                  <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                    <X className="w-5 h-5 text-zinc-400" />
                  </button>
                </div>

                <form onSubmit={handleAddIdea} className="space-y-6">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Title</label>
                    <input 
                      autoFocus
                      type="text" 
                      required
                      placeholder="What's the idea?" 
                      className="w-full bg-zinc-50 border-zinc-200 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                      value={newIdea.title}
                      onChange={(e) => setNewIdea({ ...newIdea, title: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Platform</label>
                      <select 
                        className="w-full bg-zinc-50 border-zinc-200 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                        value={newIdea.platform}
                        onChange={(e) => setNewIdea({ ...newIdea, platform: e.target.value as any })}
                      >
                        {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Status</label>
                      <select 
                        className="w-full bg-zinc-50 border-zinc-200 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                        value={newIdea.status}
                        onChange={(e) => setNewIdea({ ...newIdea, status: e.target.value as any })}
                      >
                        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Tags (comma separated)</label>
                    <input 
                      type="text" 
                      placeholder="AI, Marketing, Tutorial..." 
                      className="w-full bg-zinc-50 border-zinc-200 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                      value={newIdea.tags}
                      onChange={(e) => setNewIdea({ ...newIdea, tags: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Notes</label>
                    <textarea 
                      rows={3}
                      placeholder="Add some details..." 
                      className="w-full bg-zinc-50 border-zinc-200 rounded-xl py-3 px-4 text-sm focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                      value={newIdea.notes}
                      onChange={(e) => setNewIdea({ ...newIdea, notes: e.target.value })}
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-[0.98]"
                  >
                    Save Idea
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
