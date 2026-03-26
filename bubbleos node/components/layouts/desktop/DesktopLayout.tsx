/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState, useEffect, useRef } from 'react';
import { Wifi, Battery, Search, Bell, Calendar, ChevronDown, Monitor, Layout, RefreshCw, Command, CloudSun } from 'lucide-react';
import { WindowFrame } from '../../Window';
import { Taskbar } from '../../Taskbar';
import { CommandPalette } from '../../CommandPalette';
import { Icon } from '../../Icon';
import { ControlCenter, NotificationOverlay, Notification } from '../../Overlays';
import { ContextMenu } from '../../ContextMenu';
import { AppDefinition, WindowInstance, SystemSettings } from '../../../types';
import { AnimatePresence, motion } from 'motion/react';
import { format } from 'date-fns';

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

const CalendarWidget = () => (
    <div className="w-36 h-36 bg-white/10 backdrop-blur-md rounded-2xl p-3 flex flex-col items-center justify-center text-white shadow-lg border border-white/10 hover:bg-white/20 transition-colors cursor-default select-none group">
        <span className="text-xs font-semibold uppercase text-red-400 group-hover:text-red-300 transition-colors">{format(new Date(), 'EEEE')}</span>
        <span className="text-5xl font-thin tracking-tighter">{format(new Date(), 'd')}</span>
        <span className="text-xs opacity-60 mt-1">No events</span>
    </div>
);

const WeatherWidget = () => (
    <div className="w-36 h-36 bg-gradient-to-br from-blue-400/20 to-blue-600/20 backdrop-blur-md rounded-2xl p-3 flex flex-col justify-between text-white shadow-lg border border-white/10 hover:bg-white/10 transition-all cursor-default select-none">
        <div className="flex justify-between items-start">
            <div className="flex flex-col">
                <span className="font-semibold text-sm">San Francisco</span>
                <span className="text-[10px] opacity-70">Mostly Clear</span>
            </div>
            <CloudSun size={18} className="text-yellow-300" />
        </div>
        <div className="flex flex-col">
            <span className="text-4xl font-light">72°</span>
            <div className="flex gap-2 text-[10px] opacity-70 mt-1">
                <span>H:78°</span>
                <span>L:62°</span>
            </div>
        </div>
    </div>
);

import { WALLPAPERS } from '../../../constants';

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
    // --- State ---
    const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
    const [activeOverlay, setActiveOverlay] = useState<'none' | 'control' | 'notification' | 'calendar'>('none');
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
    const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [notifications, setNotifications] = useState<Notification[]>([]);

    // Context Menu
    useEffect(() => {
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY });
        };
        window.addEventListener('contextmenu', handleContextMenu);
        return () => window.removeEventListener('contextmenu', handleContextMenu);
    }, []);

    // Clock
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Welcome Notification
    useEffect(() => {
        const timer = setTimeout(() => {
            setNotifications(prev => [
                { id: 'welcome', title: 'Welcome to BubbleOS', message: 'Experience the new GlassOS design language.', timestamp: Date.now(), icon: <span className="text-xl">✨</span> },
                ...prev
            ]);
        }, 1500);
        return () => clearTimeout(timer);
    }, []);

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsCommandPaletteOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleBgClick = () => {
        setSelectedIconId(null);
        setActiveOverlay('none');
        setContextMenu(null);
    };

    const dismissNotification = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    return (
        <div 
            className="w-full h-full relative overflow-hidden bg-black selection:bg-blue-500/30 cursor-default"
            onPointerDown={handleBgClick}
        >
            {/* Wallpaper Layer */}
            <div 
                className="absolute inset-0 transition-transform duration-700 z-0"
                style={{ 
                    backgroundImage: settings.wallpaper.includes('url') ? settings.wallpaper : undefined, 
                    background: !settings.wallpaper.includes('url') ? settings.wallpaper : undefined,
                    backgroundSize: 'cover', 
                    backgroundPosition: 'center',
                }}
            />
            
            {/* Noise Overlay */}
            <div className="noise-overlay" />

            {/* Top Bar */}
            <div className="absolute top-0 left-0 right-0 h-8 bg-black/20 backdrop-blur-md border-b border-white/5 z-[100] flex justify-between items-center px-4 text-white text-xs font-medium select-none">
                <div className="flex items-center gap-4">
                    <span className="font-bold text-white/90">BubbleOS</span>
                    <div className="flex gap-3 text-white/70">
                        <span className="hover:text-white cursor-pointer transition-colors">File</span>
                        <span className="hover:text-white cursor-pointer transition-colors">Edit</span>
                        <span className="hover:text-white cursor-pointer transition-colors">View</span>
                        <span className="hover:text-white cursor-pointer transition-colors">Window</span>
                        <span className="hover:text-white cursor-pointer transition-colors">Help</span>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-white/70">
                        <Wifi size={14} />
                        <Battery size={14} />
                    </div>
                    <div className="h-3 w-px bg-white/10" />
                    <div className="flex items-center gap-2 cursor-pointer hover:bg-white/10 px-2 py-0.5 rounded transition-colors" onClick={() => setActiveOverlay(activeOverlay === 'control' ? 'none' : 'control')}>
                        <span>{format(currentTime, 'EEE MMM d')}</span>
                        <span>{format(currentTime, 'h:mm a')}</span>
                    </div>
                </div>
            </div>

            {/* Widgets Area */}
            <div className="absolute top-12 right-6 flex flex-col gap-4 z-0 pointer-events-auto">
                <CalendarWidget />
                <WeatherWidget />
            </div>

            {/* Desktop Icons Grid */}
            <div className="absolute top-12 left-6 bottom-24 w-auto z-10 grid grid-flow-col grid-rows-[repeat(auto-fill,100px)] gap-x-2 gap-y-2 content-start items-start pointer-events-none">
                 {appDefinitions.map(app => (
                     <div key={app.id} className="w-[84px] h-[100px] flex justify-center pointer-events-auto">
                        <Icon 
                            app={app}
                            size="lg"
                            isSelected={selectedIconId === app.id}
                            onInteract={() => setSelectedIconId(app.id)}
                            onDoubleClick={() => onOpenApp(app)}
                        />
                     </div>
                 ))}
            </div>

            {/* Windows Layer */}
            <AnimatePresence>
                {windows.map((win) => (
                    !win.isMinimized && (
                        <WindowFrame
                            key={win.id}
                            windowState={win}
                            isActive={activeWindowId === win.id}
                            isMobile={false}
                            isDarkMode={settings.darkMode}
                            onFocus={() => onFocusWindow(win.id)}
                            onClose={() => onCloseWindow(win.id)}
                            onMinimize={() => onMinimizeWindow(win.id)}
                            onMaximize={(isMax) => onUpdateWindowRect({ isMaximized: isMax })}
                            onUpdateWindowRect={onUpdateWindowRect}
                        >
                            {renderAppContent(win.appId)}
                        </WindowFrame>
                    )
                ))}
            </AnimatePresence>

            {/* Taskbar */}
            <Taskbar
                openWindows={windows}
                activeWindowId={activeWindowId}
                onWindowSelect={onFocusWindow}
                onAppLaunch={onOpenApp}
                isMobile={false}
            />

            {/* Command Palette */}
            <CommandPalette 
                isOpen={isCommandPaletteOpen} 
                onClose={() => setIsCommandPaletteOpen(false)} 
                onLaunchApp={onOpenApp} 
            />

            {/* Notifications */}
            <NotificationOverlay notifications={notifications} onDismiss={dismissNotification} />

            {/* Control Center Overlay */}
            <AnimatePresence>
                {activeOverlay === 'control' && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        className="absolute top-10 right-4 z-[9999]"
                    >
                         <div className="w-[320px] glass-panel rounded-2xl p-4">
                            <ControlCenter 
                                settings={settings} 
                                onToggleSetting={(k, v) => onUpdateSettings({[k]: v})} 
                                onClose={() => setActiveOverlay('none')} 
                                isEmbedded={true}
                            />
                         </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Context Menu */}
            {contextMenu && (
                <ContextMenu 
                    x={contextMenu.x} 
                    y={contextMenu.y} 
                    onClose={() => setContextMenu(null)}
                    items={[
                        { label: 'Refresh', action: () => window.location.reload() },
                        { label: 'New Folder', action: () => console.log('New folder') },
                        { label: 'Change Wallpaper', action: () => {
                            const wallpapers = WALLPAPERS.map(w => w.value);
                            const currentIndex = wallpapers.indexOf(settings.wallpaper);
                            const nextIndex = (currentIndex + 1) % wallpapers.length;
                            onUpdateSettings({ wallpaper: wallpapers[nextIndex] });
                        }},
                        { label: 'Settings', action: () => onOpenApp(appDefinitions.find(a => a.id === 'settings')!) }
                    ]}
                />
            )}
        </div>
    );
};
