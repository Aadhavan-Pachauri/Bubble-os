/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useRef, useState, useEffect} from 'react';
import { Wifi, Bluetooth, Moon, Sun, Plane, Share2, Focus, Music, Volume2, Battery, Flashlight, X, Play, SkipForward, Search, Signal, BatteryCharging, Bell } from 'lucide-react';
import { SystemSettings, WindowInstance, AppDefinition } from '../types';
import { APP_DEFINITIONS_CONFIG } from '../constants';
import { Icon } from './Icon';
import { motion, AnimatePresence } from 'motion/react';

export interface Notification {
    id: string;
    title: string;
    message: string;
    icon?: React.ReactNode;
    timestamp: number;
}

export const NotificationOverlay: React.FC<{notifications: Notification[], onDismiss: (id: string) => void}> = ({notifications, onDismiss}) => {
    return (
        <div className="fixed top-14 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
            <AnimatePresence>
                {notifications.map(n => (
                    <motion.div 
                        key={n.id}
                        initial={{ opacity: 0, x: 50, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                        className="pointer-events-auto w-80 bg-white/80 dark:bg-[#1c1c1e]/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-3 flex gap-3 cursor-pointer hover:bg-white/90 transition-colors"
                        onClick={() => onDismiss(n.id)}
                    >
                        <div className="w-10 h-10 rounded-xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xl">
                            {n.icon || <Bell size={20} />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline">
                                <span className="font-bold text-sm truncate dark:text-white">{n.title}</span>
                                <span className="text-[10px] text-gray-500">Now</span>
                            </div>
                            <div className="text-xs text-gray-600 dark:text-gray-300 leading-tight line-clamp-2">{n.message}</div>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    )
}

// --- SPOTLIGHT SEARCH ---
export const SpotlightSearch: React.FC<{
    apps: AppDefinition[];
    onOpenApp: (app: AppDefinition) => void;
    onClose: () => void;
}> = ({ apps, onOpenApp, onClose }) => {
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const filteredApps = apps.filter(app => app.name.toLowerCase().includes(query.toLowerCase()));

    useEffect(() => {
        // Auto-focus input on mount
        const timer = setTimeout(() => inputRef.current?.focus(), 50);
        
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, filteredApps.length - 1));
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                if (filteredApps.length > 0) {
                    onOpenApp(filteredApps[selectedIndex]);
                    onClose();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            clearTimeout(timer);
        };
    }, [filteredApps, selectedIndex, onClose, onOpenApp]);

    // Reset index on query change
    useEffect(() => setSelectedIndex(0), [query]);

    return (
        <div className="fixed inset-0 z-[10000] bg-black/20 backdrop-blur-sm flex justify-center items-start pt-[20vh]" onClick={onClose}>
            <div 
                className="w-[600px] bg-[#1c1c1e]/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-[fadeIn_0.1s] ring-1 ring-white/10"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center px-4 py-4 border-b border-white/10 gap-3">
                    <Search className="text-gray-400" size={24} />
                    <input 
                        ref={inputRef}
                        className="flex-1 bg-transparent text-2xl text-white outline-none placeholder:text-gray-500 font-light"
                        placeholder="Search BubbleOS"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                </div>
                {filteredApps.length > 0 && (
                    <div className="max-h-[300px] overflow-y-auto py-2">
                        {filteredApps.map((app, i) => (
                            <div 
                                key={app.id}
                                className={`px-4 py-3 flex items-center gap-4 cursor-pointer transition-colors ${i === selectedIndex ? 'bg-blue-600 text-white' : 'text-gray-200 hover:bg-white/5'}`}
                                onClick={() => { onOpenApp(app); onClose(); }}
                                onMouseEnter={() => setSelectedIndex(i)}
                            >
                                <div className="text-2xl">{app.icon}</div>
                                <div className="flex-1">
                                    <div className="font-medium text-lg leading-none">{app.name}</div>
                                    <div className={`text-xs mt-1 ${i === selectedIndex ? 'text-blue-200' : 'text-gray-500'}`}>Application</div>
                                </div>
                                {i === selectedIndex && <div className="text-xs opacity-70 bg-white/20 px-2 py-1 rounded">↵ Enter</div>}
                            </div>
                        ))}
                    </div>
                )}
                 {query && filteredApps.length === 0 && (
                    <div className="p-8 text-center text-gray-500">No results found</div>
                )}
                 {!query && filteredApps.length === 0 && (
                    <div className="p-8 text-center text-gray-500">Type to search apps</div>
                )}
            </div>
        </div>
    );
};

// --- APP SWITCHER CARD ---
const SwitcherCard: React.FC<{
    win: WindowInstance;
    app?: AppDefinition;
    onSelect: () => void;
    onClose: () => void;
}> = ({ win, app, onSelect, onClose }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const startY = useRef(0);
    const currentY = useRef(0);

    const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
        startY.current = 'touches' in e ? e.touches[0].clientY : e.clientY;
        if (cardRef.current) cardRef.current.style.transition = 'none';
    };

    const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
        const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const delta = y - startY.current;
        if (delta < 0) { // Only allow dragging up (Closing)
            currentY.current = delta;
             if (delta < -10) e.stopPropagation();
            if (cardRef.current) {
                cardRef.current.style.transform = `translateY(${delta}px) scale(${1 + (delta/1000)})`;
                cardRef.current.style.opacity = `${1 + (delta/300)}`;
            }
        }
    };

    const handleTouchEnd = () => {
        if (cardRef.current) cardRef.current.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
        if (currentY.current < -150) { 
             if (cardRef.current) {
                 cardRef.current.style.transform = `translateY(-100vh)`;
                 cardRef.current.style.opacity = '0';
             }
             setTimeout(onClose, 200);
        } else {
             if (cardRef.current) {
                 cardRef.current.style.transform = '';
                 cardRef.current.style.opacity = '1';
             }
        }
        currentY.current = 0;
    };

    return (
        <div 
            ref={cardRef}
            className="snap-center shrink-0 w-[70vw] h-[60vh] flex flex-col items-center gap-4 relative group cursor-grab active:cursor-grabbing"
            style={{ touchAction: 'pan-x' }} 
            onClick={(e) => { 
                if (Math.abs(currentY.current) < 10) {
                     e.stopPropagation(); 
                     onSelect(); 
                }
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            onMouseLeave={handleTouchEnd}
        >
            <div className="flex items-center gap-2 text-white drop-shadow-md pointer-events-none">
                <span className="text-2xl">{app?.icon}</span>
                <span className="font-bold">{app?.name}</span>
            </div>
            <div className="w-full h-full bg-white rounded-[2rem] overflow-hidden shadow-2xl relative">
                 <div className="absolute inset-0 bg-gray-100 flex items-center justify-center pointer-events-none">
                     <img src={app?.icon} className="w-20 h-20 opacity-20 grayscale" alt="" />
                 </div>
            </div>
        </div>
    );
}

// --- APP SWITCHER CONTAINER ---
export const AppSwitcher: React.FC<{
    windows: WindowInstance[];
    onCloseWindow: (id: string) => void;
    onSelectWindow: (id: string) => void;
    onCloseSwitcher: () => void;
    wallpaper: string;
}> = ({ windows, onCloseWindow, onSelectWindow, onCloseSwitcher }) => {
    const sortedWindows = [...windows].reverse(); 
    return (
        <div 
            className="fixed inset-0 z-[9999] backdrop-blur-xl bg-black/40 flex items-center overflow-x-auto snap-x snap-mandatory px-8 gap-6 animate-[fadeIn_0.2s]"
            onClick={onCloseSwitcher}
        >
            {sortedWindows.length === 0 && (
                <div className="text-white text-center w-full font-medium text-lg opacity-50">No recent apps</div>
            )}
            {sortedWindows.map(win => {
                const app = APP_DEFINITIONS_CONFIG.find(a => a.id === win.appId);
                return (
                   <SwitcherCard key={win.id} win={win} app={app} onSelect={() => onSelectWindow(win.id)} onClose={() => onCloseWindow(win.id)} />
                )
            })}
        </div>
    );
};

// --- CONTROL CENTER ---
export const ControlCenter: React.FC<{
    settings: SystemSettings;
    onToggleSetting: (key: keyof SystemSettings, val: any) => void;
    onClose: () => void;
    style?: React.CSSProperties; 
    isEmbedded?: boolean; // New prop to handle desktop popup mode
}> = ({ settings, onToggleSetting, onClose, style, isEmbedded }) => {
    
    // --- REAL DEVICE INFO STATE ---
    const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
    const [isCharging, setIsCharging] = useState(false);
    const [networkType, setNetworkType] = useState<string>('WiFi');

    useEffect(() => {
        // Battery
        if ('getBattery' in navigator) {
            (navigator as any).getBattery().then((battery: any) => {
                setBatteryLevel(Math.round(battery.level * 100));
                setIsCharging(battery.charging);
                
                battery.addEventListener('levelchange', () => setBatteryLevel(Math.round(battery.level * 100)));
                battery.addEventListener('chargingchange', () => setIsCharging(battery.charging));
            });
        }

        // Network
        if ('connection' in navigator) {
             const conn = (navigator as any).connection;
             setNetworkType(conn.effectiveType ? conn.effectiveType.toUpperCase() : 'WiFi');
             conn.addEventListener('change', () => {
                 setNetworkType(conn.effectiveType ? conn.effectiveType.toUpperCase() : 'WiFi');
             });
        }
    }, []);

    // Wrapper Logic: If embedded, we don't use the full-screen overlay wrapper
    const Wrapper = isEmbedded ? React.Fragment : 'div';
    const wrapperProps = isEmbedded ? {} : {
        className: "absolute inset-0 z-[9998] bg-black/10 backdrop-blur-[0px]",
        onClick: onClose,
        style: style
    };

    return (
        <Wrapper {...wrapperProps}>
            <div 
                className={`${isEmbedded ? 'w-full h-full' : 'absolute top-4 right-4 w-[90vw]'} bg-black/60 backdrop-blur-3xl rounded-[24px] p-4 text-white grid grid-cols-2 gap-3 shadow-2xl origin-top-right border border-white/10`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Connectivity Grid */}
                <div className="bg-[#1c1c1e] rounded-[18px] p-3 grid grid-cols-2 gap-3 aspect-square">
                    <div className="flex flex-col items-center justify-center gap-1 bg-blue-500 rounded-full w-full h-full active:scale-95 transition-transform overflow-hidden">
                        <Wifi fill="white" size={18} />
                        <span className="text-[10px] font-bold">{networkType}</span>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-1 bg-blue-500 rounded-full w-full h-full active:scale-95 transition-transform overflow-hidden">
                        <Bluetooth fill="white" size={18} />
                        <span className="text-[10px] font-bold">On</span>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-1 bg-gray-500/50 rounded-full w-full h-full active:scale-95 transition-transform overflow-hidden">
                        <Plane size={18} />
                        <span className="text-[10px] font-bold">Off</span>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-1 bg-green-500 rounded-full w-full h-full active:scale-95 transition-transform overflow-hidden">
                        {isCharging ? <BatteryCharging size={18} /> : <Battery size={18} />}
                        <span className="text-[10px] font-bold">{batteryLevel !== null ? `${batteryLevel}%` : '--'}</span>
                    </div>
                </div>

                {/* Media Controls */}
                <div className="bg-[#1c1c1e] rounded-[18px] p-3 flex flex-col justify-between active:scale-95 transition-transform">
                     <div className="flex items-center gap-2"><Music size={18} className="text-gray-400" /><span className="text-xs text-gray-400 truncate">Not Playing</span></div>
                     <div className="flex justify-center gap-3 mt-2"><SkipForward size={20} className="rotate-180 fill-white" /><Play size={20} className="fill-white" /><SkipForward size={20} className="fill-white" /></div>
                </div>

                {/* Toggles */}
                <div className="col-span-2 grid grid-cols-4 gap-3">
                     <div className="aspect-square bg-[#1c1c1e] rounded-[18px] flex items-center justify-center active:bg-white active:text-black transition-colors active:scale-90"><Moon size={20} /></div>
                     <div className="aspect-square bg-[#1c1c1e] rounded-[18px] flex items-center justify-center active:bg-white active:text-black transition-colors active:scale-90"><Flashlight size={20} /></div>
                     <div className="aspect-square bg-[#1c1c1e] rounded-[18px] flex items-center justify-center active:scale-90 transition-transform"><Focus size={20} /></div>
                     <div className="aspect-square bg-[#1c1c1e] rounded-[18px] flex items-center justify-center active:scale-90 transition-transform"><Share2 size={20} /></div>
                </div>

                {/* Sliders */}
                <div className="col-span-2 space-y-3 py-1">
                    <div className="h-12 bg-[#1c1c1e] rounded-[14px] flex items-center px-3 gap-3"><Sun size={18} className="text-gray-400" /><div className="flex-1 h-full bg-white rounded-[12px] scale-y-75 origin-left w-[70%] relative overflow-hidden"></div></div>
                    <div className="h-12 bg-[#1c1c1e] rounded-[14px] flex items-center px-3 gap-3"><Volume2 size={18} className="text-gray-400" /><div className="flex-1 h-full bg-white rounded-[12px] scale-y-75 origin-left w-[50%] relative overflow-hidden"></div></div>
                </div>
            </div>
            
            {!isEmbedded && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/20 rounded-full"></div>}
        </Wrapper>
    );
};

// --- NOTIFICATION CENTER ---
export const NotificationCenter: React.FC<{onClose: () => void, style?: React.CSSProperties}> = ({onClose, style}) => (
     <div 
        className="fixed inset-0 z-[9997] backdrop-blur-md bg-black/20 flex flex-col items-center pt-12" 
        onClick={onClose}
        style={style}
    >
         <div className="text-6xl font-thin text-white mb-2">
             {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
         </div>
         <div className="text-lg text-white font-medium mb-8">
             {new Date().toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'})}
         </div>
         <div className="w-[90%] max-w-md space-y-2">
             <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl shadow-lg flex gap-3">
                 <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center text-white"><span className="text-xl">💬</span></div>
                 <div>
                     <div className="font-bold text-black text-sm">Messages</div>
                     <div className="text-black text-sm">Mom: Call me back!</div>
                 </div>
                 <span className="text-xs text-gray-500 ml-auto">Now</span>
             </div>
         </div>
         <div className="mt-auto mb-8 text-white text-xs font-semibold uppercase tracking-widest opacity-60">Swipe up to unlock</div>
     </div>
);