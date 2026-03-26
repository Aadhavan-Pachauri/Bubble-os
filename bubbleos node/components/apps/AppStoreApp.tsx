/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState } from 'react';
import { Search, CloudDownload, Check } from 'lucide-react';
import { AppDefinition } from '../../types';
import { APP_DEFINITIONS_CONFIG } from '../../constants';

// Reusing AppLayout from SystemApps via internal copy to avoid circular deps if refactoring strictly
// For now, I'll inline a simple layout or assume props are passed to maintain the "refactor" spirit
// In a real project, AppLayout would be in components/common/

const AppLayout: React.FC<{children: React.ReactNode, darkMode: boolean, bgClass?: string}> = ({children, darkMode, bgClass}) => (
    <div className={`h-full flex flex-col ${bgClass || (darkMode ? 'bg-black text-white' : 'bg-white text-black')}`}>
        {children}
    </div>
);

interface AppStoreProps {
    darkMode: boolean;
    installedApps: string[];
    onInstallApp: (id: string) => void;
}

export const AppStoreApp: React.FC<AppStoreProps> = ({ darkMode, installedApps, onInstallApp }) => {
    const [activeTab, setActiveTab] = useState<'today' | 'games' | 'apps' | 'search'>('today');

    // Featured Hero
    const renderHero = () => (
        <div className="w-full aspect-[4/3] bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-6 text-white flex flex-col justify-end shadow-lg mb-8 relative overflow-hidden group">
            <div className="absolute inset-0 bg-black/10 group-active:bg-black/20 transition-colors"></div>
            <span className="relative z-10 text-xs font-bold uppercase tracking-wider opacity-80 mb-1">Featured App</span>
            <h2 className="relative z-10 text-3xl font-bold mb-2">BubbleOS Beta</h2>
            <p className="relative z-10 text-sm opacity-90 mb-4">Try the new desktop mode.</p>
            {installedApps.includes('beta') ? (
                <button className="relative z-10 bg-white/20 backdrop-blur-md text-white px-6 py-2 rounded-full font-bold text-sm w-max">OPEN</button>
            ) : (
                <button onClick={() => onInstallApp('beta')} className="relative z-10 bg-white text-blue-600 px-6 py-2 rounded-full font-bold text-sm w-max shadow-md active:scale-95 transition-transform">GET</button>
            )}
        </div>
    );

    const renderAppList = (category?: string) => {
        const apps = APP_DEFINITIONS_CONFIG.filter(app => !app.isDefault && (category ? app.category === category : true));
        return (
            <div className="space-y-6">
                {apps.map(app => (
                    <div key={app.id} className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-sm" style={{backgroundColor: app.color}}>
                            {app.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-lg truncate">{app.name}</h3>
                            <p className="text-gray-500 text-sm truncate">{app.description || app.category}</p>
                        </div>
                        <button 
                            onClick={() => !installedApps.includes(app.id) && onInstallApp(app.id)}
                            className={`px-5 py-1.5 rounded-full font-bold text-sm transition-all ${
                                installedApps.includes(app.id) 
                                    ? 'bg-gray-200 text-gray-500 cursor-default' 
                                    : 'bg-blue-100 text-blue-600 active:scale-95'
                            }`}
                        >
                            {installedApps.includes(app.id) ? 'OPEN' : 'GET'}
                        </button>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <AppLayout darkMode={darkMode}>
            <div className="flex-1 overflow-y-auto pb-20 p-5">
                {activeTab === 'today' && (
                    <div className="animate-[fadeIn_0.3s]">
                        <div className="text-xs font-bold text-gray-500 uppercase mb-1">{new Date().toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'})}</div>
                        <h1 className="text-4xl font-bold mb-6">Today</h1>
                        {renderHero()}
                        <h2 className="text-xl font-bold mb-4 mt-8">Essential Apps</h2>
                        {renderAppList()}
                    </div>
                )}
                {activeTab === 'apps' && (
                     <div className="animate-[fadeIn_0.3s]">
                        <h1 className="text-4xl font-bold mb-6">Apps</h1>
                        {renderAppList()}
                     </div>
                )}
                {activeTab === 'search' && (
                     <div className="animate-[fadeIn_0.3s]">
                        <h1 className="text-4xl font-bold mb-6">Search</h1>
                        <div className={`flex items-center h-10 rounded-xl px-3 gap-2 mb-6 ${darkMode ? 'bg-[#1c1c1e]' : 'bg-gray-100'}`}>
                             <Search className="text-gray-500" size={18} />
                             <input placeholder="Games, Apps, Stories and More" className="bg-transparent flex-1 outline-none font-medium" />
                        </div>
                        <div className="text-center mt-20 text-gray-500">
                            Search results will appear here.
                        </div>
                     </div>
                )}
            </div>

            {/* Tab Bar */}
            <div className={`absolute bottom-0 left-0 right-0 h-[80px] pb-5 border-t ${darkMode ? 'bg-black/90 border-white/10' : 'bg-white/90 border-gray-200'} backdrop-blur-xl flex items-center justify-around text-[10px] font-medium`}>
                <button onClick={() => setActiveTab('today')} className={`flex flex-col items-center gap-1 ${activeTab === 'today' ? 'text-blue-500' : 'text-gray-400'}`}>
                    <div className="text-xl">📅</div>
                    Today
                </button>
                <button onClick={() => setActiveTab('games')} className={`flex flex-col items-center gap-1 ${activeTab === 'games' ? 'text-blue-500' : 'text-gray-400'}`}>
                     <div className="text-xl">🚀</div>
                    Games
                </button>
                <button onClick={() => setActiveTab('apps')} className={`flex flex-col items-center gap-1 ${activeTab === 'apps' ? 'text-blue-500' : 'text-gray-400'}`}>
                     <div className="text-xl">📱</div>
                    Apps
                </button>
                 <button onClick={() => setActiveTab('search')} className={`flex flex-col items-center gap-1 ${activeTab === 'search' ? 'text-blue-500' : 'text-gray-400'}`}>
                     <Search size={24} />
                    Search
                </button>
            </div>
        </AppLayout>
    );
};