/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';
import { icons, LucideProps, Minus } from 'lucide-react';
import {AppDefinition} from '../types';

interface IconProps {
  app: AppDefinition;
  onInteract: () => void;
  onDoubleClick?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isEditing?: boolean;
  isSelected?: boolean;
  onRemove?: () => void;
  onDragStart?: (e: React.PointerEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  hideLabel?: boolean;
}

const LucideIcon = ({ name, ...props }: { name: string } & LucideProps) => {
  // lucide-react >= 0.414.0: `HelpCircle` was renamed in the icons namespace; use `CircleHelp` as fallback.
  const IconComponent = (icons as any)[name] || (icons as any).CircleHelp;
  return <IconComponent {...props} />;
};

export const Icon: React.FC<IconProps> = ({app, onInteract, onDoubleClick, size = 'lg', isEditing, isSelected, onRemove, onDragStart, onContextMenu, hideLabel}) => {
  const sizeClasses = {
      sm: 'w-10 h-10',
      md: 'w-12 h-12',
      lg: 'w-16 h-16',
      xl: 'w-20 h-20'
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-1.5 cursor-pointer select-none transition-transform active:scale-95 group relative ${isEditing ? 'animate-jiggle' : ''}`}
      onPointerDown={onDragStart}
      onClick={(e) => { e.stopPropagation(); onInteract(); }}
      onDoubleClick={(e) => { e.stopPropagation(); onDoubleClick?.(); }}
      onContextMenu={onContextMenu}
      style={{ touchAction: 'none' }} 
      role="button"
      aria-label={`Open ${app.name}`}>
      
      {/* Delete Badge */}
      {isEditing && !app.isDefault && (
          <div 
            onPointerDown={(e) => e.stopPropagation()} 
            onClick={(e) => { e.stopPropagation(); onRemove?.(); }}
            className="absolute -top-2 -left-2 w-6 h-6 bg-gray-200 rounded-full z-20 flex items-center justify-center shadow-md animate-none active:scale-90 transition-transform"
          >
              <Minus size={14} className="text-black font-bold" />
          </div>
      )}

      {/* iOS Squircle Icon */}
      <div 
        className={`${sizeClasses[size]} rounded-[22%] flex items-center justify-center shadow-lg text-white relative overflow-hidden transition-all duration-200 ${isSelected ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-black/20' : ''}`}
        style={{ 
            backgroundColor: app.color,
            background: `linear-gradient(135deg, ${app.color}, ${adjustColor(app.color, -20)})`
        }}
      >
        <LucideIcon name={app.lucideIcon} className="w-1/2 h-1/2 drop-shadow-sm" strokeWidth={2} />
        {/* Gloss Effect */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/30 pointer-events-none"></div>
      </div>

      {!hideLabel && (
          <span className={`text-xs text-white font-medium drop-shadow-md tracking-tight max-w-[80px] truncate text-center px-1.5 py-0.5 rounded ${isSelected ? 'bg-blue-600/80' : 'opacity-90 group-hover:opacity-100'}`}>
            {app.name}
          </span>
      )}
    </div>
  );
};

// Helper to darken color slightly for gradient
function adjustColor(color: string, amount: number) {
    return color; 
}
