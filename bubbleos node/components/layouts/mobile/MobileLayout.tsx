/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useRef, useState } from 'react';
import { Wifi, Battery } from 'lucide-react';
import { Icon } from '../../Icon';
import { Taskbar } from '../../Taskbar';
import { WindowFrame } from '../../Window';
import { HomeIndicator } from '../../HomeIndicator';
import { AppSwitcher, ControlCenter, NotificationCenter } from '../../Overlays';
import { AppDefinition, WindowInstance, SystemSettings } from '../../../types';

interface MobileLayoutProps {
    windows: WindowInstance[];
    activeWindowId: string | null;
    settings: SystemSettings;
    appDefinitions: AppDefinition[];
    onFocusWindow: (id: string) => void;
    onCloseWindow: (id: string) => void;
    onMinimizeWindow: (id: string) => void;
    onOpenApp: (app: AppDefinition) => void;
    onUninstallApp: (id: string) => void;
    onUpdateSettings: (s: Partial<SystemSettings>) => void;
    renderAppContent: (appId: string) => React.ReactNode;
    setZCounter: React.Dispatch<React.SetStateAction<number>>;
}

export const MobileLayout: React.FC<MobileLayoutProps> = ({
    windows,
    activeWindowId,
    settings,
    appDefinitions,
    onFocusWindow,
    onCloseWindow,
    onMinimizeWindow,
    onOpenApp,
    onUninstallApp,
    onUpdateSettings,
    renderAppContent,
    setZCounter
}) => {
    // --- Local State for Gestures ---
    const [isEditingHomeScreen, setIsEditingHomeScreen] = useState(false);
    const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
    const [isAppSwitcherOpen, setIsAppSwitcherOpen] = useState(false);
    const [activeOverlay, setActiveOverlay] = useState<'none' | 'control' | 'notification'>('none');
    const [overlayTranslateY, setOverlayTranslateY] = useState(-window.innerHeight);
    const [showDockOverride, setShowDockOverride] = useState(false);

    // Refs
    const activeWindowRef = useRef<HTMLDivElement>(null);
    const iconsContainerRef = useRef<HTMLDivElement>(null);
    const wallpaperRef = useRef<HTMLDivElement>(null);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pressStartRef = useRef<{x: number, y: number} | null>(null);
    const pressedAppIdRef = useRef<string | null>(null);

    // --- Gesture Physics State ---
    const gestureState = useRef({
        startY: 0,
        currentY: 0,
        startTime: 0,
        active: false,
        hasLifted: false // Tracks if we've actually moved the window enough to count as a drag
    });

    // --- App Icon Interactions ---
    const handleAppIconPointerDown = (e: React.PointerEvent, appId: string) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        pressedAppIdRef.current = appId;
        pressStartRef.current = { x: e.clientX, y: e.clientY };
        if (isEditingHomeScreen) {
            setDraggedAppId(appId);
        } else {
            longPressTimerRef.current = setTimeout(() => {
               setIsEditingHomeScreen(true);
               setDraggedAppId(appId);
               if (navigator.vibrate) navigator.vibrate(50);
               longPressTimerRef.current = null;
            }, 600);
        }
    };

    const handleAppIconPointerMove = (e: React.PointerEvent) => {
        if (longPressTimerRef.current && pressStartRef.current) {
            const dx = e.clientX - pressStartRef.current.x;
            const dy = e.clientY - pressStartRef.current.y;
            if (Math.hypot(dx, dy) > 15) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
                pressedAppIdRef.current = null;
            }
        }
    };

    const handleAppIconPointerUp = (e: React.PointerEvent) => {
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
            if (pressedAppIdRef.current && !isEditingHomeScreen) {
               const app = appDefinitions.find(a => a.id === pressedAppIdRef.current);
               if (app) onOpenApp(app);
            }
        }
        setDraggedAppId(null);
        pressedAppIdRef.current = null;
        if (isEditingHomeScreen || draggedAppId) {
          try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch(err) {}
        }
    };

    // --- Bottom Gesture (Home / Switcher) ---
    // Using PointerEvents for robust mouse/touch tracking
    const handleBottomPointerDown = (e: React.PointerEvent) => {
        if (settings.isLocked || isEditingHomeScreen) return;
        
        // CRITICAL: Capture pointer to track movement even if cursor leaves the handle area
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        
        gestureState.current = {
            startY: e.clientY,
            currentY: e.clientY,
            startTime: Date.now(),
            active: true,
            hasLifted: false
        };

        // Prepare elements for 1:1 direct manipulation (disable CSS transitions)
        if (activeWindowRef.current) {
            activeWindowRef.current.style.transition = 'none';
            activeWindowRef.current.style.animation = 'none'; // Disable opening animation if still running
        }
        if (iconsContainerRef.current) iconsContainerRef.current.style.transition = 'none';
        if (wallpaperRef.current) wallpaperRef.current.style.transition = 'none';
    };

    const handleBottomPointerMove = (e: React.PointerEvent) => {
        if (!gestureState.current.active) return;
        e.preventDefault(); // Prevent scrolling on touch devices

        const deltaY = gestureState.current.startY - e.clientY;
        gestureState.current.currentY = e.clientY;

        // Threshold to start moving visual elements (prevents accidental jitters)
        if (!gestureState.current.hasLifted && Math.abs(deltaY) > 5) {
            gestureState.current.hasLifted = true;
        }

        if (activeWindowId && deltaY > 0 && gestureState.current.hasLifted) {
            const screenH = window.innerHeight;
            // Non-linear progress for "weight" feel
            const progress = Math.min(deltaY / screenH, 1);
            const scaleVal = Math.max(0.6, 1 - (progress * 0.5));
            
            // Apply physics to window
            if (activeWindowRef.current) {
                // translate moves up with finger, scale shrinks it
                activeWindowRef.current.style.transform = `translateY(${-deltaY}px) scale(${scaleVal})`;
                activeWindowRef.current.style.borderRadius = `${Math.min(48, deltaY / 5)}px`;
            }

            // Parallax Background
            if (wallpaperRef.current) {
                // Wallpaper scales UP slightly as window shrinks (depth effect)
                wallpaperRef.current.style.transform = `scale(${0.92 + (progress * 0.08)})`;
            }

            // Fade in Icons
            if (iconsContainerRef.current) {
                iconsContainerRef.current.style.transform = `scale(${0.85 + (progress * 0.15)})`;
                iconsContainerRef.current.style.opacity = `${Math.max(0, (progress - 0.1) * 2)}`;
            }
        } else if (!activeWindowId && deltaY > 0) {
            // Dragging up from Home Screen -> Switcher Hint?
            // For now, just maybe bounce the icons?
        }
    };

    const handleBottomPointerUp = (e: React.PointerEvent) => {
        if (!gestureState.current.active) return;
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
        gestureState.current.active = false;

        const deltaY = gestureState.current.startY - e.clientY;
        const duration = Date.now() - gestureState.current.startTime;
        const velocity = deltaY / duration; // px/ms

        // Re-enable smooth transitions for the "settle"
        const springEase = 'all 0.5s cubic-bezier(0.32, 0.72, 0, 1)';
        
        if (activeWindowRef.current) activeWindowRef.current.style.transition = springEase;
        if (wallpaperRef.current) wallpaperRef.current.style.transition = springEase;
        if (iconsContainerRef.current) iconsContainerRef.current.style.transition = springEase;

        if (activeWindowId) {
            // INTENT LOGIC
            const isFlick = velocity > 0.8; // Fast swipe
            const isPastThreshold = deltaY > window.innerHeight * 0.25; // Dragged high enough
            const isFarUp = deltaY > window.innerHeight * 0.6; // Dragged very high

            if (isFlick || isFarUp) {
                // 1. Close App (Home)
                onMinimizeWindow(activeWindowId);
                setShowDockOverride(false);
                
                // Reset BG to full state visually
                if (wallpaperRef.current) wallpaperRef.current.style.transform = 'scale(1)';
                if (iconsContainerRef.current) {
                    iconsContainerRef.current.style.transform = 'scale(1)';
                    iconsContainerRef.current.style.opacity = '1';
                }
            } else if (isPastThreshold) {
                // 2. Open Switcher (Slow drag to middle)
                setIsAppSwitcherOpen(true);
                
                // Reset window transform for when we return, 
                // but switcher will mount and hide active window anyway.
                if (activeWindowRef.current) {
                    activeWindowRef.current.style.transform = '';
                    activeWindowRef.current.style.borderRadius = '0px';
                }
            } else {
                // 3. Snap Back (Cancel)
                if (activeWindowRef.current) {
                    activeWindowRef.current.style.transform = 'translateY(0) scale(1)';
                    activeWindowRef.current.style.borderRadius = '0px';
                }
                if (wallpaperRef.current) wallpaperRef.current.style.transform = 'scale(0.92)';
                if (iconsContainerRef.current) {
                    iconsContainerRef.current.style.transform = 'scale(0.85)';
                    iconsContainerRef.current.style.opacity = '0';
                }
            }
        } else {
            // If on home screen, dragging up opens switcher
            if (deltaY > 100) setIsAppSwitcherOpen(true);
        }
    };

    // --- Top Gesture ---
    const handleTopStart = (e: React.TouchEvent | React.MouseEvent) => {
        if (settings.isLocked || isEditingHomeScreen) return;
        const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const type = x > window.innerWidth / 2 ? 'control' : 'notification';
        
        topGestureRef.current = { startY: y, startX: x, active: true, type };
        setActiveOverlay(type);
        setOverlayTranslateY(-window.innerHeight); 
    };
    const topGestureRef = useRef({ startY: 0, startX: 0, active: false, type: 'none' as 'none'|'control'|'notification' });

    const handleTopMove = (e: React.TouchEvent | React.MouseEvent) => {
        if (!topGestureRef.current.active) return;
        const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const deltaY = y - topGestureRef.current.startY;
        const newTranslate = -window.innerHeight + deltaY;
        if (newTranslate <= 0) setOverlayTranslateY(newTranslate);
    };

    const handleTopEnd = (e: React.TouchEvent | React.MouseEvent) => {
        if (!topGestureRef.current.active) return;
        topGestureRef.current.active = false;
        const y = 'changedTouches' in e ? e.changedTouches[0].clientY : e.clientY;
        const deltaY = y - topGestureRef.current.startY;
        
        if (deltaY > 200) {
            setOverlayTranslateY(0); 
        } else {
            setOverlayTranslateY(-window.innerHeight); 
            setTimeout(() => setActiveOverlay('none'), 300);
        }
    };

    // Calculate Dock Visibility
    const isDockVisible = (!activeWindowId && !isAppSwitcherOpen && activeOverlay === 'none' && !isEditingHomeScreen) || showDockOverride;

    return (
        <div className="w-full h-full relative overflow-hidden bg-black" onClick={() => setShowDockOverride(false)}>
            {/* Wallpaper */}
            <div 
                ref={wallpaperRef}
                className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)]"
                style={{ 
                    background: settings.wallpaper, 
                    backgroundSize: 'cover', 
                    backgroundPosition: 'center',
                    transform: (activeWindowId || isAppSwitcherOpen) ? 'scale(0.92)' : 'scale(1)',
                    filter: isEditingHomeScreen ? 'blur(5px) brightness(0.7)' : 'none'
                }}
                onPointerDown={() => setIsEditingHomeScreen(false)}
            />

            {/* Top Gesture Hitbox */}
             <div 
                className="absolute top-0 left-0 right-0 h-8 z-[10000] touch-action-none"
                onTouchStart={handleTopStart} onTouchMove={handleTopMove} onTouchEnd={handleTopEnd}
                onMouseDown={handleTopStart} onMouseMove={handleTopMove} onMouseUp={handleTopEnd}
            ></div>

            {/* Status Bar */}
            <div className="absolute top-0 left-0 right-0 h-12 z-[100] flex justify-between items-center px-8 text-white font-semibold text-[15px] pointer-events-none drop-shadow-md">
                <span>{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                <div className="flex gap-1.5 items-center"><Wifi size={16} /><Battery size={20} /></div>
            </div>

            {/* Home Screen Icons Grid */}
            <div 
                ref={iconsContainerRef}
                className={`absolute inset-0 p-6 flex content-start flex-wrap gap-6 transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] pt-16`}
                style={{
                    transform: (activeWindowId || isAppSwitcherOpen) ? 'scale(0.85)' : 'scale(1)',
                    opacity: (activeWindowId || isAppSwitcherOpen) ? 0 : 1,
                    pointerEvents: (activeWindowId || isAppSwitcherOpen) ? 'none' : 'auto',
                }}
            >
                <div 
                    className="w-full grid grid-cols-4 gap-y-8 gap-x-4 place-items-center"
                    style={{ touchAction: 'none' }} 
                    onPointerMove={handleAppIconPointerMove}
                    onPointerUp={handleAppIconPointerUp}
                >
                    {appDefinitions.map(app => (
                        <div key={app.id} data-app-id={app.id} className="relative z-10">
                            <Icon 
                                app={app} 
                                onInteract={() => {}} 
                                size="md" 
                                isEditing={isEditingHomeScreen}
                                onRemove={() => onUninstallApp(app.id)}
                                onDragStart={(e) => handleAppIconPointerDown(e, app.id)}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Windows */}
            {windows.map((win) => (
                <div key={win.id} style={{ display: isAppSwitcherOpen ? 'none' : (win.isMinimized ? 'none' : 'block') }}>
                <WindowFrame
                    ref={win.id === activeWindowId ? activeWindowRef : null}
                    windowState={win}
                    isActive={activeWindowId === win.id}
                    isMobile={true} 
                    isDarkMode={settings.darkMode}
                    onFocus={() => onFocusWindow(win.id)}
                    onClose={() => onCloseWindow(win.id)}
                    onMinimize={() => onMinimizeWindow(win.id)}
                    onMaximize={() => {}}
                    onUpdateRect={() => {}}
                >
                    {renderAppContent(win.appId)}
                </WindowFrame>
                </div>
            ))}

             {/* Overlays */}
            {isAppSwitcherOpen && (
                <AppSwitcher 
                    windows={windows} 
                    onCloseWindow={onCloseWindow}
                    onSelectWindow={(id) => { 
                         onFocusWindow(id);
                         setIsAppSwitcherOpen(false); 
                    }}
                    onCloseSwitcher={() => setIsAppSwitcherOpen(false)}
                    wallpaper={settings.wallpaper}
                />
            )}

            {/* Top Overlays */}
            <div 
                className="fixed inset-0 z-[9998] pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.19,1,0.22,1)]"
                style={{ 
                    transform: `translateY(${overlayTranslateY}px)`,
                    pointerEvents: overlayTranslateY > -window.innerHeight + 10 ? 'auto' : 'none' 
                }}
            >
                {activeOverlay === 'control' && <ControlCenter settings={settings} onToggleSetting={(k, v) => onUpdateSettings({[k]: v})} onClose={() => { setActiveOverlay('none'); setOverlayTranslateY(-window.innerHeight); }} />}
                {activeOverlay === 'notification' && <NotificationCenter onClose={() => { setActiveOverlay('none'); setOverlayTranslateY(-window.innerHeight); }} />}
            </div>

            {/* Bottom Gesture Zone (The Home Area) */}
            {/* Using PointerEvents here for universal support (Mouse/Touch) */}
            {!isEditingHomeScreen && <div
                className="fixed bottom-0 left-0 right-0 h-10 z-[10001] touch-action-none cursor-grab active:cursor-grabbing"
                onPointerDown={handleBottomPointerDown}
                onPointerMove={handleBottomPointerMove}
                onPointerUp={handleBottomPointerUp}
                onPointerCancel={handleBottomPointerUp}
            ></div>}

            {/* Home Indicator Visual */}
            {!isAppSwitcherOpen && activeOverlay === 'none' && !isEditingHomeScreen && (
                <div className="fixed bottom-0 left-0 right-0 h-8 z-[9999] pointer-events-none">
                    <HomeIndicator onInteraction={() => {}} isDarkMode={activeWindowId ? settings.darkMode : true} />
                </div>
            )}

            {/* Dock */}
            <div className="fixed bottom-0 left-0 right-0 z-[1000] pointer-events-none">
                <div className="pointer-events-auto">
                    <Taskbar
                        openWindows={windows}
                        activeWindowId={activeWindowId}
                        onWindowSelect={() => {}}
                        onAppLaunch={(app) => { onOpenApp(app); setShowDockOverride(false); }}
                        isMobile={true}
                        isVisible={isDockVisible}
                    />
                </div>
            </div>
            
             {/* Edit Done Button */}
            {isEditingHomeScreen && (
                <div className="absolute top-4 right-4 z-[9999] animate-[fadeIn_0.2s]">
                    <button onClick={() => setIsEditingHomeScreen(false)} className="bg-white/20 backdrop-blur-md border border-white/20 text-white px-4 py-1.5 rounded-full font-semibold text-sm shadow-lg active:scale-95 transition-transform">Done</button>
                </div>
            )}
        </div>
    );
};