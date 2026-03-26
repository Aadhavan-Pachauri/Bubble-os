/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useRef, useEffect, useState} from 'react';
import {AppDefinition} from '../types';
import {Search, Power, Settings} from 'lucide-react';
import {Icon} from './Icon';

interface StartMenuProps {
  apps: AppDefinition[];
  onAppOpen: (app: AppDefinition) => void;
  onClose: () => void;
  isMobile: boolean;
  darkMode: boolean;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  apps,
  onAppOpen,
  onClose,
  isMobile,
  darkMode
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isMobile) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    // Delay adding listener to prevent immediate closing if button click bubbles
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 100);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, isMobile]);

  const filteredApps = apps.filter(app => app.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div
      ref={menuRef}
      className={`z-[2000] flex flex-col overflow-hidden transition-all duration-200 animate-[fadeIn_0.15s] ${
        isMobile 
          ? 'fixed inset-0 bg-black/90 backdrop-blur-3xl pt-12 px-4' 
          : `absolute bottom-16 left-4 w-[600px] h-[650px] ${darkMode ? 'bg-[#1c1c1e]/95 border-white/10' : 'bg-white/95 border-gray-200'} backdrop-blur-3xl border rounded-2xl shadow-2xl p-6`
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Search Bar */}
      <div className="mb-6 relative">
        <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} size={18} />
        <input 
            type="text" 
            placeholder="Search for apps, settings, and documents" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full ${darkMode ? 'bg-[#2c2c2e] text-white' : 'bg-gray-100 text-black'} border-none rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow`}
            autoFocus
        />
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
          <div className="flex justify-between items-center mb-4">
              <h3 className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-black'}`}>Pinned</h3>
              <button className={`text-xs px-2 py-1 rounded hover:bg-gray-500/10 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>All apps {'>'}</button>
          </div>
          
          <div className="grid grid-cols-6 gap-4">
            {filteredApps.map((app) => (
            <div key={app.id} className="flex flex-col items-center group">
                <button
                    className={`flex flex-col items-center justify-center p-2 rounded-lg hover:bg-white/10 transition-colors w-full active:scale-95`}
                    onClick={() => { onAppOpen(app); onClose(); }}
                >
                    <div className="transform scale-75">
                         <Icon app={app} onInteract={() => {}} size="sm" hideLabel />
                    </div>
                    <span className={`mt-1 text-xs font-medium text-center truncate w-full ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                        {app.name}
                    </span>
                </button>
            </div>
            ))}
          </div>
      </div>
      
      {/* Footer */}
      <div className={`mt-4 pt-4 border-t ${darkMode ? 'border-white/10' : 'border-gray-200'} flex justify-between items-center`}>
          <div className="flex items-center gap-3 px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">U</div>
              <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-black'}`}>User</span>
          </div>
          <button className={`p-2 rounded-lg hover:bg-white/10 ${darkMode ? 'text-white' : 'text-black'}`}>
              <Power size={20} />
          </button>
      </div>
    </div>
  );
};