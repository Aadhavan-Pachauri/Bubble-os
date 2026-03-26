/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Monitor, ChevronUp } from 'lucide-react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { format } from 'date-fns';

interface LockScreenProps {
  onUnlock: () => void;
  wallpaper: string;
  mode: 'mobile' | 'tablet' | 'desktop';
}

export const LockScreen: React.FC<LockScreenProps> = ({ onUnlock, wallpaper, mode }) => {
  const [time, setTime] = useState(new Date());
  const y = useMotionValue(0);
  const opacity = useTransform(y, [0, -300], [1, 0]);
  const scale = useTransform(y, [0, -300], [1, 0.9]);
  const blur = useTransform(y, [0, -300], [0, 10]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Desktop Keyboard Listener ---
  useEffect(() => {
    if (mode === 'desktop') {
      const handleKeyDown = () => onUnlock();
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [mode, onUnlock]);

  const handleDragEnd = (event: any, info: any) => {
    if (mode === 'desktop') return;
    if (info.offset.y < -150) {
      animate(y, -window.innerHeight, { duration: 0.3, ease: "easeIn" }).then(onUnlock);
    } else {
      animate(y, 0, { type: "spring", stiffness: 300, damping: 30 });
    }
  };

  return (
    <motion.div 
        className="absolute inset-0 z-[99999] flex flex-col items-center text-white overflow-hidden bg-black"
        style={{ 
            backgroundImage: wallpaper.includes('url') ? wallpaper : undefined,
            backgroundColor: wallpaper.includes('url') ? undefined : wallpaper,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            y,
            opacity,
            scale,
            filter: `blur(${blur}px)`
        }}
        drag={mode !== 'desktop' ? "y" : false}
        dragConstraints={{ top: -window.innerHeight, bottom: 0 }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        onClick={mode === 'desktop' ? onUnlock : undefined}
    >
      {/* Status Bar Placeholder */}
      <div className="w-full h-12 flex justify-between items-center px-6 pt-2">
         <span className="text-sm font-medium tracking-wide">{format(time, 'EEE, MMM d')}</span>
         <div className="flex gap-2">
             <div className="w-4 h-4 rounded-full border border-white/40"></div>
             <div className="w-4 h-4 rounded-full border border-white/40"></div>
         </div>
      </div>

      <div className="mt-24 flex flex-col items-center drop-shadow-2xl pointer-events-none select-none">
        <Lock className="w-8 h-8 mb-6 opacity-60" />
        <div className="text-[120px] font-thin tracking-tighter leading-none font-[system-ui]">
            {format(time, 'h:mm')}
        </div>
        <div className="text-2xl font-medium mt-4 opacity-90 tracking-wide">
            {format(time, 'EEEE, MMMM d')}
        </div>
      </div>

      <motion.div 
        className="mt-auto mb-12 flex flex-col items-center pointer-events-none select-none opacity-70"
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
      >
         {mode === 'desktop' ? (
           <div className="flex flex-col items-center gap-3">
             <span className="text-sm font-semibold tracking-widest uppercase opacity-80">Press any key to unlock</span>
             <Monitor size={24} className="opacity-60" />
           </div>
         ) : (
           <div className="flex flex-col items-center gap-2">
             <ChevronUp size={24} className="opacity-60" />
             <span className="text-xs font-semibold tracking-widest uppercase opacity-80">Swipe up to open</span>
             <div className="w-32 h-1 bg-white/50 rounded-full mt-4"></div>
           </div>
         )}
      </motion.div>
    </motion.div>
  );
};
