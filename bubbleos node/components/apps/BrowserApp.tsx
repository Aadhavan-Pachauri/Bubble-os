/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState } from 'react';
import { Search, ChevronRight, Plus, RefreshCw } from 'lucide-react';

export const BrowserApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
  const [tabs, setTabs] = useState([{id: '1', url: 'https://www.google.com/search?igu=1', title: 'Google'}]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [showTabs, setShowTabs] = useState(false);
  const [inputUrl, setInputUrl] = useState('');

  const activeTab = tabs.find(t => t.id === activeTabId);

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    let target = inputUrl || activeTab?.url || '';
    if (!target) return;
    if (!target.startsWith('http')) target = 'https://' + target;
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, url: target, title: target } : t));
  };

  if (showTabs) {
      return (
          <div className={`h-full flex flex-col ${darkMode ? 'bg-[#1c1c1e]' : 'bg-gray-800'}`}>
              <div className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-y-auto">
                  {tabs.map(tab => (
                      <div key={tab.id} className="relative aspect-[3/4] bg-white rounded-xl overflow-hidden shadow-lg transform transition-transform active:scale-95" onClick={() => { setActiveTabId(tab.id); setShowTabs(false); }}>
                          <div className="absolute top-0 left-0 right-0 h-6 bg-gray-200 flex items-center px-2 text-xs truncate text-black font-medium">
                              {tab.title}
                          </div>
                          <iframe src={tab.url} className="w-[400%] h-[400%] origin-top-left scale-[0.25] pointer-events-none mt-6" />
                          <button 
                             className="absolute top-1 right-1 w-4 h-4 bg-gray-400 rounded-full flex items-center justify-center text-white text-[10px]"
                             onClick={(e) => { e.stopPropagation(); setTabs(t => t.filter(x => x.id !== tab.id)); }}
                          >✕</button>
                      </div>
                  ))}
              </div>
              <div className="h-16 flex items-center justify-between px-8 bg-black/50 backdrop-blur-lg border-t border-white/10">
                  <button onClick={() => setShowTabs(false)} className="text-white font-medium">Done</button>
                  <button onClick={() => {
                      const newId = Date.now().toString();
                      setTabs([...tabs, {id: newId, url: 'https://www.google.com/search?igu=1', title: 'New Tab'}]);
                      setActiveTabId(newId);
                      setShowTabs(false);
                  }} className="text-blue-500"><Plus size={30}/></button>
              </div>
          </div>
      )
  }

  return (
    <div className={`h-full flex flex-col ${darkMode ? 'bg-[#1c1c1e]' : 'bg-white'}`}>
        <iframe src={activeTab?.url} className="flex-1 w-full bg-white border-none" title="browser" />
        
        {/* Bottom Bar */}
        <div className={`h-[80px] pb-6 px-4 flex items-center gap-4 border-t ${darkMode ? 'bg-[#1c1c1e] border-gray-800' : 'bg-[#f0f0f0] border-gray-300'}`}>
            <div className="flex gap-4 text-blue-500"><ChevronRight className="rotate-180"/><ChevronRight /></div>
            <form onSubmit={handleGo} className="flex-1">
                <div className={`flex items-center h-10 rounded-lg px-3 gap-2 ${darkMode ? 'bg-[#2c2c2e]' : 'bg-white shadow-sm'}`}>
                    <span className="text-xs">🔒</span>
                    <input 
                        key={activeTab?.id}
                        className={`flex-1 bg-transparent outline-none text-[17px] text-center ${darkMode ? 'text-white' : 'text-black'}`}
                        defaultValue={activeTab?.url}
                        onChange={(e) => setInputUrl(e.target.value)}
                    />
                    <RefreshCw size={14} className="text-gray-500"/>
                </div>
            </form>
            <button onClick={() => setShowTabs(true)} className="relative w-8 h-8 flex items-center justify-center border-2 border-current rounded-lg text-blue-500 text-xs font-bold">
                {tabs.length}
            </button>
        </div>
    </div>
  );
};