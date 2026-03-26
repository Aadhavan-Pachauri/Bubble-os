import React from 'react';

interface ContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
    items: { label: string; action: () => void }[];
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose, items }) => {
    return (
        <div 
            className="fixed z-[9999] bg-black/80 backdrop-blur-md border border-white/10 rounded-lg shadow-xl p-1 text-white text-sm"
            style={{ top: y, left: x }}
            onClick={(e) => e.stopPropagation()}
        >
            {items.map((item, i) => (
                <button 
                    key={i} 
                    className="w-full text-left px-4 py-2 hover:bg-white/10 rounded-md"
                    onClick={() => { item.action(); onClose(); }}
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
};
