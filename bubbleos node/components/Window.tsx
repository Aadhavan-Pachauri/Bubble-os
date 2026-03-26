import React, { useRef } from 'react';
import { motion, useDragControls } from 'motion/react';
import { WindowInstance } from '../types';
import { X, Minus, Maximize2, Minimize2 } from 'lucide-react';

interface WindowFrameProps {
  windowState: WindowInstance;
  isActive: boolean;
  isMobile: boolean;
  isDarkMode: boolean;
  children: React.ReactNode;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: (isMax: boolean) => void;
  onUpdateWindowRect: (rect: any) => void;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({
  windowState,
  isActive,
  isMobile,
  isDarkMode,
  children,
  onFocus,
  onClose,
  onMinimize,
  onMaximize,
  onUpdateWindowRect,
}) => {
  const dragControls = useDragControls();
  const windowRef = useRef<HTMLDivElement>(null);

  // If mobile, we don't use the window frame logic, we just render full screen
  if (isMobile) {
      return (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-[500] bg-black flex flex-col"
          >
              {/* Mobile Handle */}
              <div className="h-6 flex justify-center items-center bg-transparent" onPointerDown={() => onMinimize()}>
                  <div className="w-12 h-1.5 bg-gray-700 rounded-full" />
              </div>
              <div className="flex-1 overflow-hidden relative">{children}</div>
          </motion.div>
      );
  }

  const handleDragEnd = (event: any, info: any) => {
    const { x, y } = info.point;
    const win = windowRef.current;
    if (!win) return;

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const titleBarHeight = 40;

    // 1. Containment (Title bar must stay in)
    // The window can go out, but the title bar must stay within [0, screenHeight - titleBarHeight]
    // The window's x can be anything, but let's restrict it so at least some part of the window is visible.
    let newX = Math.max(-(win.offsetWidth - 50), Math.min(x, screenWidth - 50));
    let newY = Math.max(0, Math.min(y, screenHeight - titleBarHeight));

    // 2. Snapping (Windows style)
    const snapThreshold = 100;
    
    // Top edge -> Maximize
    if (y < snapThreshold) {
        onMaximize(true);
        return;
    }
    
    // Left edge -> Snap left
    if (x < snapThreshold) {
        onUpdateWindowRect({ isMaximized: false, x: 0, y: 0, width: screenWidth / 2, height: screenHeight });
        return;
    }
    
    // Right edge -> Snap right
    if (x > screenWidth - snapThreshold) {
        onUpdateWindowRect({ isMaximized: false, x: screenWidth / 2, y: 0, width: screenWidth / 2, height: screenHeight });
        return;
    }

    onUpdateWindowRect({ isMaximized: false, x: newX, y: newY });
  };

  return (
    <motion.div
      ref={windowRef}
      drag={true}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      onDragEnd={handleDragEnd}
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ 
        opacity: windowState.isMinimized ? 0 : 1, 
        scale: windowState.isMinimized ? 0.8 : (windowState.isMaximized ? 1 : 1),
        x: windowState.isMaximized ? 0 : windowState.x,
        y: windowState.isMaximized ? 0 : windowState.y,
        width: windowState.isMaximized ? '100vw' : windowState.width,
        height: windowState.isMaximized ? '100vh' : windowState.height,
        borderRadius: windowState.isMaximized ? 0 : 16
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      style={{ position: 'absolute', zIndex: windowState.zIndex }}
      onPointerDown={onFocus}
      className={`
        flex flex-col overflow-hidden
        ${isActive ? 'shadow-2xl ring-1 ring-white/20' : 'shadow-lg ring-1 ring-white/5 opacity-90'}
        glass-panel
      `}
    >
      {/* Title Bar */}
      <div 
        onPointerDown={(e) => {
            onFocus();
            if (windowState.isMaximized) {
                // Calculate relative position to keep mouse in same spot
                const rect = windowRef.current?.getBoundingClientRect();
                const relativeX = e.clientX / (rect?.width || window.innerWidth);
                const newWidth = windowState.width || 900;
                const newX = e.clientX - (newWidth * relativeX);
                onUpdateWindowRect({ isMaximized: false, x: newX, y: e.clientY - 20, width: newWidth });
            }
            dragControls.start(e);
        }}
        onDoubleClick={() => onMaximize(!windowState.isMaximized)}
        className="h-10 flex items-center justify-between px-4 select-none cursor-default bg-white/5 border-b border-white/5"
      >
        <div className="flex items-center gap-2 group">
             <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center text-[8px] text-black/0 group-hover:text-black/50 transition-colors"><X size={8} strokeWidth={4}/></button>
             <button onClick={(e) => { e.stopPropagation(); onMinimize(); }} className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-400 flex items-center justify-center text-[8px] text-black/0 group-hover:text-black/50 transition-colors"><Minus size={8} strokeWidth={4}/></button>
             <button onClick={(e) => { e.stopPropagation(); onMaximize(!windowState.isMaximized); }} className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-400 flex items-center justify-center text-[8px] text-black/0 group-hover:text-black/50 transition-colors">
                 {windowState.isMaximized ? <Minimize2 size={8} strokeWidth={4}/> : <Maximize2 size={8} strokeWidth={4}/>}
             </button>
        </div>
        
        <div className="absolute left-1/2 -translate-x-1/2 text-xs font-medium text-white/70 pointer-events-none">
            {windowState.title}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 relative overflow-hidden bg-[#050505]">
          {children}
          {/* Overlay to prevent iframe capturing clicks while dragging */}
          {!isActive && <div className="absolute inset-0 bg-transparent" />}
      </div>

      {/* Resize Handle */}
      {!windowState.isMaximized && (
          <div 
              className="absolute bottom-0 right-0 w-6 h-6 cursor-se-resize z-50"
              onPointerDown={(e) => {
                  e.stopPropagation();
                  onFocus();
                  const startX = e.clientX;
                  const startY = e.clientY;
                  const startWidth = windowState.width;
                  const startHeight = windowState.height;

                  const handlePointerMove = (moveEvent: PointerEvent) => {
                      const newWidth = Math.max(300, startWidth + (moveEvent.clientX - startX));
                      const newHeight = Math.max(200, startHeight + (moveEvent.clientY - startY));
                      onUpdateWindowRect({ width: newWidth, height: newHeight });
                  };

                  const handlePointerUp = () => {
                      window.removeEventListener('pointermove', handlePointerMove);
                      window.removeEventListener('pointerup', handlePointerUp);
                  };

                  window.addEventListener('pointermove', handlePointerMove);
                  window.addEventListener('pointerup', handlePointerUp);
              }}
          />
      )}
    </motion.div>
  );
};
