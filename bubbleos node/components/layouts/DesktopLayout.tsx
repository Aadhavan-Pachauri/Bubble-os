/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useRef, useState } from 'react';
import { Wifi, Battery, Search, Command } from 'lucide-react';
import { WindowFrame } from '../Window';
import { Taskbar } from '../Taskbar';
import { Icon } from '../Icon';
import { AppDefinition, WindowInstance, SystemSettings } from '../../types';

interface DesktopLayoutProps {
    windows: WindowInstance[];
    activeWindowId: string | null;
    settings: SystemSettings;
    appDefinitions: AppDefinition[];
    onFocusWindow: (id: string) => void;
    onCloseWindow: (id: string) => void;
    onMinimizeWindow: (id: string) => void;
    onOpenApp: (app: AppDefinition) => void;
    onUpdateWindowRect: (rect: any) => void;
    onUninstallApp: (id: string) => void;
    onUpdateSettings: (s: Partial<SystemSettings>) => void;
    renderAppContent: (appId: string) => React.ReactNode;
}

export const DesktopLayout: React.FC<DesktopLayoutProps> = ({
    windows,
    activeWindowId,
    settings,
    appDefinitions,
    onFocusWindow,
    onCloseWindow,
    onMinimizeWindow,
    onOpenApp,
    onUpdateWindowRect,
    onUninstallApp,
    onUpdateSettings,
    renderAppContent
}) => {
    // Desktop Interaction State
    const [selectedIconId, setSelectedIconId] = useState<string | null>(null);

    // Desktop doesn't use gestures, it uses direct manipulation
    return (
        <div className="w-full h-full relative overflow-hidden bg-black selection:bg-blue-500/30">
            {/* Wallpaper */}
            <div 
                className="absolute inset-0 transition-transform duration-700"
                style={{ 
                    background: settings.wallpaper, 
                    backgroundSize: 'cover', 
                    backgroundPosition: 'center',
                }}
                onClick={() => setSelectedIconId(null)}
            />

            {/* Desktop Menu Bar (Mac-style) */}
            <div className="absolute top-0 left-0 right-0 h-8 bg-black/40 backdrop-blur-xl border-b border-white/5 z-[9999] flex justify-between items-center px-4 text-white text-sm select-none">
                <div className="flex items-center gap-4 font-medium">
                    <span className="font-bold">BubbleOS</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">File</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">Edit</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">View</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">Go</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">Window</span>
                    <span className="opacity-80 hover:opacity-100 cursor-pointer">Help</span>
                </div>
                <div className="flex items-center gap-4">
                    <Search size={14} className="opacity-80" />
                    <span className="opacity-80">{new Date().toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric'})}</span>
                    <span className="font-semibold">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    <Wifi size={14} />
                    <Search size={14} />
                    <Command size={14} />
                </div>
            </div>

            {/* Desktop Icons (Grid starts top-right or top-left, we do top-left column) */}
            <div className="absolute top-10 left-4 bottom-20 flex flex-col flex-wrap content-start gap-2 w-full pointer-events-none">
                 {appDefinitions.map(app => (
                     <div key={app.id} className="pointer-events-auto">
                        <div 
                            className={`w-24 group flex flex-col items-center gap-1 p-2 rounded-lg border ${selectedIconId === app.id ? 'bg-white/20 border-white/20' : 'border-transparent hover:bg-white/5'}`}
                            onClick={(e) => { e.stopPropagation(); setSelectedIconId(app.id); }}
                            onDoubleClick={() => onOpenApp(app)}
                        >
                            <div className="scale-75 origin-bottom">
                                <Icon 
                                    app={app} 
                                    onInteract={() => {}} // Double click handled by parent
                                    size="md"
                                />
                            </div>
                            {/* Desktop text usually has text-shadow */}
                            <span className={`text-xs text-white text-center font-medium px-1 rounded ${selectedIconId === app.id ? 'bg-blue-600' : 'drop-shadow-md'}`}>
                                {app.name}
                            </span>
                        </div>
                     </div>
                 ))}
            </div>

            {/* Windows */}
            {windows.map((win) => (
                <div key={win.id} style={{ display: win.isMinimized ? 'none' : 'block' }}>
                    <WindowFrame
                        windowState={win}
                        isActive={activeWindowId === win.id}
                        isMobile={false} // Desktop Mode
                        isDarkMode={settings.darkMode}
                        onFocus={() => onFocusWindow(win.id)}
                        onClose={() => onCloseWindow(win.id)}
                        onMinimize={() => onMinimizeWindow(win.id)}
                        onMaximize={() => { /* Maximize logic */ }}
                        onUpdateRect={onUpdateWindowRect}
                    >
                        {renderAppContent(win.appId)}
                    </WindowFrame>
                </div>
            ))}

            {/* Taskbar (Always Visible on Desktop) */}
            <div className="fixed bottom-4 left-0 right-0 z-[1000] flex justify-center">
                <Taskbar
                    openWindows={windows}
                    activeWindowId={activeWindowId}
                    onWindowSelect={onFocusWindow}
                    onAppLaunch={onOpenApp}
                    isMobile={false}
                    isVisible={true}
                />
            </div>
        </div>
    );
};