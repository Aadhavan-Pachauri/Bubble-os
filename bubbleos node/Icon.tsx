/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';
import { icons, LucideProps } from 'lucide-react';
import {AppDefinition} from './types';

interface IconProps {
  app: AppDefinition;
  onInteract: () => void;
}

const LucideIcon = ({ name, ...props }: { name: string } & LucideProps) => {
  const IconComponent = icons[name];

  if (!IconComponent) {
    // Fallback icon
    // lucide-react >= 0.414.0: `HelpCircle` was renamed in the icons namespace; use `CircleHelp` as fallback.
    return <icons.CircleHelp {...props} />;
  }

  return <IconComponent {...props} />;
};


export const Icon: React.FC<IconProps> = ({app, onInteract}) => {
  return (
    <div
      className="w-28 h-32 flex flex-col items-center justify-start text-center m-2 p-2 cursor-pointer select-none rounded-xl transition-colors hover:bg-white/20 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-blue-400"
      onClick={onInteract}
      onKeyDown={(e) => e.key === 'Enter' && onInteract()}
      tabIndex={0}
      role="button"
      aria-label={`Open ${app.name}`}>
      <LucideIcon name={app.lucideIcon} className="w-16 h-16 mb-2 drop-shadow-lg text-white" strokeWidth={1.5} />
      <div className="text-sm text-white font-semibold break-words max-w-full leading-tight">
        {app.name}
      </div>
    </div>
  );
};
