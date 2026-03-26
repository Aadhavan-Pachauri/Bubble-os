/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';
import { Settings, LogOut, Circle, Minus, Square } from 'lucide-react';

interface WindowProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  isAppOpen: boolean;
  appId?: string | null;
  onToggleParameters: () => void;
  onExitToDesktop: () => void;
  isParametersPanelOpen?: boolean;
}

const MenuItem: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}> = ({children, onClick, className}) => (
  <span
    className={`menu-item cursor-pointer hover:bg-white/20 p-2 rounded-md flex items-center gap-2 transition-colors ${className}`}
    onClick={onClick}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') onClick?.();
    }}
    tabIndex={0}
    role="button">
    {children}
  </span>
);

const WindowControlButton: React.FC<{
  onClick?: () => void;
  className: string;
  ariaLabel: string;
  children?: React.ReactNode;
}> = ({onClick, className, ariaLabel, children}) => (
  <button onClick={onClick} className={`w-4 h-4 rounded-full flex items-center justify-center ${className}`} aria-label={ariaLabel}>
    {children}
  </button>
);


export const Window: React.FC<WindowProps> = ({
  title,
  children,
  onClose,
  isAppOpen,
  onToggleParameters,
  onExitToDesktop,
  isParametersPanelOpen,
}) => {
  return (
    <div className="w-[900px] h-[650px] border border-white/20 rounded-2xl shadow-2xl flex flex-col relative overflow-hidden font-sans backdrop-blur-xl bg-black/50 text-white">
      {/* Title Bar */}
      <div className="bg-black/70 text-white py-2 px-4 font-semibold text-base flex justify-between items-center select-none cursor-default rounded-t-2xl flex-shrink-0">
        <div className="flex items-center gap-2">
          <WindowControlButton onClick={onClose} className="bg-red-500 hover:bg-red-600" ariaLabel="Close Window">
             {/* Icon could go here in future */}
          </WindowControlButton>
          <WindowControlButton className="bg-yellow-500 hover:bg-yellow-600" ariaLabel="Minimize Window" />
          <WindowControlButton className="bg-green-500 hover:bg-green-600" ariaLabel="Maximize Window" />
        </div>
        <span className="title-bar-text">{title}</span>
        <div className="w-16"></div>{/* Spacer */}
      </div>

      {/* Menu Bar */}
      <div className="bg-black/20 py-1.5 px-3 border-b border-white/10 select-none flex gap-2 flex-shrink-0 text-sm items-center">
        {!isParametersPanelOpen && (
          <MenuItem onClick={onToggleParameters}>
            <Settings size={16}/> <u>P</u>arameters
          </MenuItem>
        )}
        {isAppOpen && (
          <MenuItem onClick={onExitToDesktop} className="ml-auto">
            <LogOut size={16} /> Exit to Desktop
          </MenuItem>
        )}
      </div>

      {/* Content */}
      <div className="flex-grow overflow-y-auto bg-gray-50 text-gray-900">{children}</div>
    </div>
  );
};