/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState } from 'react';
import { SystemSettings } from '../../types';
import { WALLPAPERS } from '../../constants';
import { 
    Wifi, Bluetooth, Battery, Moon, Bell, Hand, LayoutGrid, 
    Image as ImageIcon, Shield, Search, LayoutPanelLeft, 
    User, Globe, Lock, Volume2, Monitor, Keyboard, Mouse, 
    HardDrive, Cloud, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';

interface SettingsAppProps {
  settings: SystemSettings;
  onUpdateSettings: (newSettings: Partial<SystemSettings>) => void;
}

export const SettingsApp: React.FC<SettingsAppProps> = ({ settings, onUpdateSettings }) => {
  const [activeCategory, setActiveCategory] = useState('Appearance');
  const [searchQuery, setSearchQuery] = useState('');

  const isDark = settings.darkMode;

  const handleToggle = (key: keyof SystemSettings, val: any) => {
      onUpdateSettings({ [key]: val });
  };
  
  const handleTaskbarToggle = (key: string, val: any) => {
      onUpdateSettings({ taskbar: { ...settings.taskbar, [key]: val } });
  };

  const categories = [
      { id: 'General', icon: <Info size={18} />, color: 'bg-gray-500' },
      { id: 'Appearance', icon: <ImageIcon size={18} />, color: 'bg-blue-500' },
      { id: 'Dock', icon: <LayoutPanelLeft size={18} />, color: 'bg-indigo-500' },
      { id: 'Control Center', icon: <LayoutGrid size={18} />, color: 'bg-gray-500' },
      { id: 'Privacy', icon: <Hand size={18} />, color: 'bg-blue-600' },
      { id: 'Wifi', icon: <Wifi size={18} />, color: 'bg-blue-500' },
      { id: 'Bluetooth', icon: <Bluetooth size={18} />, color: 'bg-blue-500' },
      { id: 'Sound', icon: <Volume2 size={18} />, color: 'bg-pink-500' },
      { id: 'Display', icon: <Monitor size={18} />, color: 'bg-blue-500' },
  ];

  const filteredCategories = categories.filter(c => c.id.toLowerCase().includes(searchQuery.toLowerCase()));

  const SidebarItem = ({ icon, label, id, color }: any) => (
      <button 
        onClick={() => setActiveCategory(id)}
        className={clsx(
            "w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors mb-0.5",
            activeCategory === id 
                ? (isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white') 
                : (isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-black/5 text-gray-700')
        )}
      >
          <div className={clsx("w-6 h-6 rounded-md flex items-center justify-center text-white shadow-sm", color)}>
            {icon}
          </div>
          {label}
      </button>
  );

  const renderContent = () => {
      switch(activeCategory) {
          case 'Appearance':
              return (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
                      <div className="flex items-center gap-4 mb-6">
                          <div className={clsx("w-16 h-16 rounded-full flex items-center justify-center text-white text-3xl font-bold bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg")}>
                              {settings.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                              <h2 className="text-xl font-bold">{settings.username}</h2>
                              <p className="text-sm opacity-60">Apple ID, iCloud+, Media & Purchases</p>
                          </div>
                      </div>

                      <div className="space-y-2">
                          <h3 className="text-xs font-semibold uppercase opacity-50 px-2">Appearance</h3>
                          <div className={clsx("p-1 rounded-xl border", isDark ? "bg-[#1c1c1e] border-white/10" : "bg-white border-gray-200")}>
                               <div className="flex items-center justify-between p-3 border-b border-white/5 last:border-0">
                                   <span className="font-medium">Dark Mode</span>
                                   <button 
                                     onClick={() => handleToggle('darkMode', !settings.darkMode)}
                                     className={clsx("w-11 h-6 rounded-full transition-colors relative", settings.darkMode ? 'bg-green-500' : 'bg-gray-300')}
                                   >
                                       <div className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform", settings.darkMode ? 'translate-x-5' : 'translate-x-0')} />
                                   </button>
                               </div>
                          </div>
                      </div>

                      <div className="space-y-2">
                          <h3 className="text-xs font-semibold uppercase opacity-50 px-2">Wallpaper</h3>
                          <div className="grid grid-cols-3 gap-3">
                              {WALLPAPERS.map(wp => (
                                  <button 
                                    key={wp.name}
                                    onClick={() => handleToggle('wallpaper', wp.value)}
                                    className={clsx(
                                        "aspect-video rounded-lg border-2 bg-cover bg-center transition-all hover:scale-105",
                                        settings.wallpaper === wp.value ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-transparent'
                                    )}
                                    style={{backgroundImage: wp.value.includes('url') ? wp.value : undefined, background: wp.value.includes('url') ? undefined : wp.value}} 
                                  />
                              ))}
                          </div>
                      </div>
                  </motion.div>
              );
            case 'Dock':
                return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
                        <div className="space-y-2">
                            <h3 className="text-xs font-semibold uppercase opacity-50 px-2">Taskbar Style</h3>
                            <div className={clsx("p-4 rounded-xl border flex gap-4", isDark ? "bg-[#1c1c1e] border-white/10" : "bg-white border-gray-200")}>
                                <button onClick={() => handleTaskbarToggle('style', 'floating')} className={clsx("flex-1 p-4 rounded-lg border-2 transition-all", settings.taskbar.style === 'floating' ? 'border-blue-500 bg-blue-500/10' : 'border-transparent bg-gray-100 dark:bg-gray-800')}>
                                    <div className="h-20 flex items-end justify-center mb-2">
                                        <div className="w-3/4 h-8 bg-gray-400/50 rounded-2xl mb-2"></div>
                                    </div>
                                    <div className="text-center font-medium">Floating</div>
                                </button>
                                <button onClick={() => handleTaskbarToggle('style', 'grounded')} className={clsx("flex-1 p-4 rounded-lg border-2 transition-all", settings.taskbar.style === 'grounded' ? 'border-blue-500 bg-blue-500/10' : 'border-transparent bg-gray-100 dark:bg-gray-800')}>
                                    <div className="h-20 flex items-end justify-center mb-0">
                                        <div className="w-full h-8 bg-gray-400/50 rounded-t-lg"></div>
                                    </div>
                                    <div className="text-center font-medium">Grounded</div>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-xs font-semibold uppercase opacity-50 px-2">Behavior</h3>
                            <div className={clsx("rounded-xl border overflow-hidden", isDark ? "bg-[#1c1c1e] border-white/10" : "bg-white border-gray-200")}>
                                 <div className="flex items-center justify-between p-3 border-b border-white/5 last:border-0">
                                  <span className="font-medium">Automatically Hide</span>
                                  <button 
                                    onClick={() => handleTaskbarToggle('autoHide', !settings.taskbar.autoHide)}
                                    className={clsx("w-11 h-6 rounded-full transition-colors relative", settings.taskbar.autoHide ? 'bg-green-500' : 'bg-gray-300')}
                                  >
                                      <div className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform", settings.taskbar.autoHide ? 'translate-x-5' : 'translate-x-0')} />
                                  </button>
                              </div>
                            </div>
                        </div>
                    </motion.div>
                )
          default:
              return (
                  <div className="flex flex-col items-center justify-center h-full opacity-50">
                      <LayoutGrid size={64} className="mb-4 opacity-20" />
                      <p className="text-lg font-medium">Select a setting to customize</p>
                  </div>
              )
      }
  };

  return (
    <div className={clsx("h-full flex font-sans", isDark ? 'bg-[#1c1c1e] text-white' : 'bg-white text-black')}>
      {/* Sidebar */}
      <div className={clsx("w-[260px] flex flex-col pt-8 pb-4 px-4 border-r", isDark ? 'border-white/10 bg-[#1c1c1e]' : 'border-gray-200 bg-gray-50')}>
          <div className="mb-4 px-2">
              <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50"/>
                  <input 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search" 
                    className={clsx(
                        "w-full rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none border transition-all",
                        isDark ? "bg-black/20 border-transparent focus:border-blue-500/50" : "bg-white border-gray-300 focus:border-blue-500"
                    )} 
                  />
              </div>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-0.5">
              {filteredCategories.map(cat => (
                  <SidebarItem key={cat.id} {...cat} />
              ))}
          </div>
      </div>

      {/* Content */}
      <div className={clsx("flex-1 p-10 overflow-y-auto", isDark ? "bg-[#121212]" : "bg-white")}>
          <h1 className="text-3xl font-bold mb-8">{activeCategory}</h1>
          {renderContent()}
      </div>
    </div>
  );
};
