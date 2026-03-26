import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Command, Sparkles, ArrowRight } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { AppDefinition } from '../types';
import { APP_DEFINITIONS_CONFIG } from '../constants';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchApp: (app: AppDefinition) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onLaunchApp }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AppDefinition[]>([]);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);

  // Search Logic
  useEffect(() => {
    if (!query) {
        setResults([]);
        setAiResponse(null);
        return;
    }

    // Local App Search
    const matchedApps = APP_DEFINITIONS_CONFIG.filter(app => 
        app.name.toLowerCase().includes(query.toLowerCase()) || 
        app.category.toLowerCase().includes(query.toLowerCase())
    );
    setResults(matchedApps);

  }, [query]);

  // AI Handler
  const handleAiSubmit = async () => {
      if (!query) return;
      setIsThinking(true);
      setAiResponse(null);
      
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
          const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash-lite-latest' });
          const result = await model.generateContent({
              contents: [{ role: 'user', parts: [{ text: `You are the AI assistant for BubbleOS. The user asked: "${query}". Keep it brief (under 50 words).` }] }]
          });
          setAiResponse(result.response.text());
      } catch (e) {
          setAiResponse("I'm having trouble connecting to the neural network.");
      } finally {
          setIsThinking(false);
      }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-[600px] max-w-[90vw] z-[10000] flex flex-col"
          >
            <div className="glass-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl">
                {/* Input Area */}
                <div className="h-16 flex items-center px-4 gap-3 border-b border-white/10">
                    <Command className="text-white/50" size={20} />
                    <input 
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAiSubmit()}
                        placeholder="Type a command or ask AI..."
                        className="flex-1 bg-transparent border-none outline-none text-lg text-white placeholder-white/30 h-full"
                    />
                    {isThinking ? (
                        <div className="animate-spin text-blue-400"><Sparkles size={20} /></div>
                    ) : (
                        <button onClick={handleAiSubmit} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                            <ArrowRight size={20} className="text-white/50" />
                        </button>
                    )}
                </div>

                {/* Results Area */}
                {(results.length > 0 || aiResponse) && (
                    <div className="p-2 max-h-[400px] overflow-y-auto">
                        {/* AI Response Section */}
                        {aiResponse && (
                            <div className="p-4 mb-2 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                                <div className="flex items-center gap-2 mb-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
                                    <Sparkles size={12} /> Gemini Intelligence
                                </div>
                                <p className="text-sm leading-relaxed text-blue-100">{aiResponse}</p>
                            </div>
                        )}

                        {/* App Results */}
                        {results.length > 0 && (
                            <div className="space-y-1">
                                <div className="px-3 py-2 text-xs font-bold text-white/30 uppercase tracking-wider">Apps</div>
                                {results.map(app => (
                                    <button
                                        key={app.id}
                                        onClick={() => { onLaunchApp(app); onClose(); }}
                                        className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/10 transition-colors text-left group"
                                    >
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: app.color }}>
                                            {/* We can't use LucideIcon here easily without importing, just use text for now or simple fallback */}
                                            <span className="text-xs">{app.icon}</span>
                                        </div>
                                        <div className="flex-1">
                                            <div className="font-medium text-white group-hover:text-blue-400 transition-colors">{app.name}</div>
                                            <div className="text-xs text-white/40">{app.category}</div>
                                        </div>
                                        <div className="text-xs text-white/20">Enter to open</div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                
                {/* Footer */}
                <div className="h-10 bg-white/5 border-t border-white/5 flex items-center justify-between px-4 text-[10px] text-white/30">
                    <div className="flex gap-2">
                        <span>Cmd K to open</span>
                        <span>Esc to close</span>
                    </div>
                    <div>BubbleOS Intelligence</div>
                </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
