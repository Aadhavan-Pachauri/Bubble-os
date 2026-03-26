import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'motion/react';
import { AppDefinition, WindowInstance } from '../types';
import { icons, LucideProps, LayoutGrid } from 'lucide-react';
import { APP_DEFINITIONS_CONFIG } from '../constants';

// --- Icon Component ---
const LucideIcon = ({ name, className }: { name: string, className?: string }) => {
  // lucide-react >= 0.414.0: `HelpCircle` was renamed in the icons namespace; use `CircleHelp` as fallback.
  const IconComponent = (icons as any)[name] || (icons as any).CircleHelp;
  return <IconComponent className={className} strokeWidth={1.5} />;
};

// --- Dock Item Component ---
function DockItem({ 
  mouseX, 
  app, 
  isOpen, 
  isActive, 
  onClick 
}: { 
  mouseX: any, 
  app: AppDefinition, 
  isOpen: boolean, 
  isActive: boolean, 
  onClick: () => void 
}) {
  const ref = useRef<HTMLDivElement>(null);

  const distance = useTransform(mouseX, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthSync = useTransform(distance, [-150, 0, 150], [45, 85, 45]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });

  return (
    <motion.div
      ref={ref}
      style={{ width }}
      className="aspect-square relative flex items-center justify-center group"
    >
      <button
        onClick={onClick}
        className="w-full h-full rounded-2xl flex items-center justify-center relative transition-all"
        style={{ 
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.2)'
        }}
      >
        <div className="text-white relative z-10 flex items-center justify-center" style={{ color: app.color }}>
             <LucideIcon name={app.lucideIcon} className="w-1/2 h-1/2" />
        </div>
        
        {/* Active Indicator */}
        {isOpen && (
            <div className={`absolute -bottom-2 w-1 h-1 rounded-full bg-white/80 transition-all duration-300 ${isActive ? 'w-3 bg-blue-400' : ''}`} />
        )}
        
        {/* Tooltip */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-black/80 border border-white/10 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap backdrop-blur-md">
            {app.name}
        </div>
      </button>
    </motion.div>
  );
}

// --- Main Taskbar Component ---
interface TaskbarProps {
  openWindows: WindowInstance[];
  activeWindowId: string | null;
  onWindowSelect: (windowId: string) => void;
  onAppLaunch: (app: AppDefinition) => void;
  isMobile: boolean;
}

export const Taskbar: React.FC<TaskbarProps> = ({
  openWindows,
  activeWindowId,
  onWindowSelect,
  onAppLaunch,
  isMobile
}) => {
  const mouseX = useMotionValue(Infinity);

  // Filter apps to show
  const pinnedApps = APP_DEFINITIONS_CONFIG.slice(0, 7);
  const runningApps = openWindows
    .map(w => APP_DEFINITIONS_CONFIG.find(a => a.id === w.appId))
    .filter(a => a && !pinnedApps.find(p => p.id === a.id)) as AppDefinition[];
    
  const uniqueRunningApps = Array.from(new Set(runningApps.map(a => a.id)))
    .map(id => runningApps.find(a => a.id === id)!);

  const displayApps = [...pinnedApps, ...uniqueRunningApps];

  if (isMobile) {
      // Simple Mobile Bar
      return (
          <div className="fixed bottom-0 left-0 right-0 h-20 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-[1000]">
              {displayApps.slice(0, 4).map(app => (
                  <button key={app.id} onClick={() => onAppLaunch(app)} className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white">
                          <LucideIcon name={app.lucideIcon} className="w-5 h-5" />
                      </div>
                  </button>
              ))}
          </div>
      )
  }

  return (
    <div className="fixed bottom-6 left-0 right-0 flex justify-center z-[1000] pointer-events-none">
      <motion.div
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="glass-dock h-16 px-4 rounded-3xl flex items-end gap-3 pb-3 pointer-events-auto"
      >
        {displayApps.map((app) => {
           const isOpen = openWindows.some(w => w.appId === app.id);
           const isActive = activeWindowId && openWindows.find(w => w.id === activeWindowId)?.appId === app.id;
           
           return (
             <DockItem
               key={app.id}
               mouseX={mouseX}
               app={app}
               isOpen={!!isOpen}
               isActive={!!isActive}
               onClick={() => {
                   if (isOpen) {
                       const win = openWindows.find(w => w.appId === app.id);
                       if (win) onWindowSelect(win.id);
                   } else {
                       onAppLaunch(app);
                   }
               }}
             />
           );
        })}
        
        {/* Divider */}
        <div className="w-px h-8 bg-white/10 mx-1 self-center" />
        
        {/* App Library / Start Button */}
        <DockItem
            mouseX={mouseX}
            app={{ id: 'library', name: 'App Library', icon: 'grid', lucideIcon: 'LayoutGrid', color: '#fff', isDefault: true, category: 'System' }}
            isOpen={false}
            isActive={false}
            onClick={() => {}} 
        />
      </motion.div>
    </div>
  );
};
