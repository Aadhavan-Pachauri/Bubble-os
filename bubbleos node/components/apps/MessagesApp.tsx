/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState, useRef, useEffect } from 'react';
import { Send, Search, Video, Phone, Info, Plus, Camera, Mic, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';
import { format } from 'date-fns';

interface Message {
    id: number;
    text: string;
    sender: 'me' | 'other';
    timestamp: Date;
}

interface Contact {
    id: number;
    name: string;
    avatar?: string;
    status: 'online' | 'offline';
    lastMessage: string;
    lastMessageTime: Date;
    unread: number;
}

export const MessagesApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [activeContactId, setActiveContactId] = useState<number>(1);
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const [contacts] = useState<Contact[]>([
        { id: 1, name: 'Mom', status: 'offline', lastMessage: 'Call me back!', lastMessageTime: new Date(Date.now() - 1000 * 60 * 60), unread: 2 },
        { id: 2, name: 'John Doe', status: 'online', lastMessage: 'Project files attached.', lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 24), unread: 0 },
        { id: 3, name: 'Team Bubble', status: 'online', lastMessage: 'Meeting at 3PM', lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 48), unread: 0 },
    ]);

    const [messages, setMessages] = useState<Record<number, Message[]>>({
        1: [
            { id: 1, text: "Hey Mom, what's up?", sender: 'me', timestamp: new Date(Date.now() - 1000 * 60 * 65) },
            { id: 2, text: "Call me back! It's urgent regarding the groceries.", sender: 'other', timestamp: new Date(Date.now() - 1000 * 60 * 60) },
        ],
        2: [
            { id: 1, text: "Did you send the files?", sender: 'me', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 25) },
            { id: 2, text: "Project files attached.", sender: 'other', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24) },
        ],
        3: [
             { id: 1, text: "Meeting at 3PM", sender: 'other', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48) },
        ]
    });

    const activeContact = contacts.find(c => c.id === activeContactId);
    const activeMessages = messages[activeContactId] || [];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [activeMessages]);

    const handleSend = () => {
        if (!inputText.trim()) return;
        const newMessage: Message = {
            id: Date.now(),
            text: inputText,
            sender: 'me',
            timestamp: new Date()
        };
        setMessages(prev => ({
            ...prev,
            [activeContactId]: [...(prev[activeContactId] || []), newMessage]
        }));
        setInputText('');
        
        // Simulate reply
        setTimeout(() => {
             const reply: Message = {
                id: Date.now() + 1,
                text: "Okay, got it!",
                sender: 'other',
                timestamp: new Date()
            };
            setMessages(prev => ({
                ...prev,
                [activeContactId]: [...(prev[activeContactId] || []), reply]
            }));
        }, 2000);
    };

    return (
        <div className={clsx("h-full flex font-sans", darkMode ? 'bg-black text-white' : 'bg-white text-black')}>
            {/* Sidebar List */}
            <div className={clsx("w-[320px] flex flex-col border-r", darkMode ? 'border-white/10 bg-[#1c1c1e]/90 backdrop-blur-xl' : 'border-gray-200 bg-gray-50/90 backdrop-blur-xl')}>
                <div className="p-4 flex justify-between items-center">
                    <button className="text-blue-500 font-medium text-lg">Edit</button>
                    <button className="text-blue-500"><Plus size={24} /></button>
                </div>
                <div className="px-4 mb-4">
                    <h1 className="text-3xl font-bold mb-2">Messages</h1>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"/>
                        <input 
                            placeholder="Search" 
                            className={clsx(
                                "w-full rounded-xl py-1.5 pl-9 pr-2 text-sm outline-none transition-all",
                                darkMode ? "bg-[#2c2c2e] focus:bg-[#3a3a3c]" : "bg-gray-200 focus:bg-gray-300"
                            )} 
                        />
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                    {contacts.map(c => (
                        <div 
                            key={c.id} 
                            onClick={() => setActiveContactId(c.id)}
                            className={clsx(
                                "px-4 py-3 flex gap-3 cursor-pointer transition-colors relative",
                                activeContactId === c.id ? (darkMode ? 'bg-blue-600/20' : 'bg-blue-100') : 'hover:bg-gray-500/10'
                            )}
                        >
                            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-gray-400 to-gray-600 flex items-center justify-center text-white font-bold text-lg">
                                {c.name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0 border-b border-gray-500/10 pb-3">
                                <div className="flex justify-between items-baseline mb-0.5">
                                    <span className="font-semibold truncate">{c.name}</span>
                                    <span className={clsx("text-xs", darkMode ? "text-gray-400" : "text-gray-500")}>
                                        {format(c.lastMessageTime, 'h:mm a')}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className={clsx("text-sm truncate pr-2", darkMode ? "text-gray-400" : "text-gray-500")}>
                                        {c.lastMessage}
                                    </span>
                                    {c.unread > 0 && (
                                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Area */}
            {activeContact ? (
                <div className="flex-1 flex flex-col bg-opacity-50">
                    {/* Header */}
                    <div className={clsx("h-16 border-b flex items-center justify-between px-6 backdrop-blur-md z-10", darkMode ? 'border-white/10 bg-[#1c1c1e]/80' : 'border-gray-200 bg-white/80')}>
                        <div className="flex flex-col items-center mx-auto">
                            <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-xs font-bold mb-0.5">
                                {activeContact.name.charAt(0)}
                            </div>
                            <span className="text-xs font-medium opacity-70">{activeContact.name}</span>
                        </div>
                        <div className="absolute right-6 flex gap-4 text-blue-500">
                            <Video size={24} />
                            <Info size={24} />
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 p-4 space-y-1 overflow-y-auto">
                        <div className="text-center text-xs text-gray-500 my-4 font-medium">
                            iMessage with {activeContact.name}
                        </div>
                        <AnimatePresence initial={false}>
                            {activeMessages.map((msg, i) => {
                                const isMe = msg.sender === 'me';
                                const showTail = i === activeMessages.length - 1 || activeMessages[i+1]?.sender !== msg.sender;
                                
                                return (
                                    <motion.div 
                                        key={msg.id}
                                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        className={clsx("flex w-full", isMe ? "justify-end" : "justify-start")}
                                    >
                                        <div 
                                            className={clsx(
                                                "max-w-[70%] px-4 py-2 text-[15px] leading-relaxed relative",
                                                isMe 
                                                    ? "bg-blue-500 text-white rounded-2xl rounded-tr-sm" 
                                                    : (darkMode ? "bg-[#2c2c2e] text-white" : "bg-[#e5e5ea] text-black") + " rounded-2xl rounded-tl-sm"
                                            )}
                                        >
                                            {msg.text}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className={clsx("p-4 pb-6 backdrop-blur-md", darkMode ? 'bg-[#1c1c1e]/80' : 'bg-white/80')}>
                        <div className={clsx("flex items-center rounded-full px-2 py-1 border", darkMode ? 'bg-[#2c2c2e] border-gray-700' : 'bg-white border-gray-300')}>
                            <button className="p-2 text-gray-400 hover:text-blue-500 transition-colors"><Plus size={24} /></button>
                            <input 
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="iMessage" 
                                className={clsx("flex-1 bg-transparent outline-none px-2 py-1.5", darkMode ? "text-white" : "text-black")} 
                            />
                            {inputText ? (
                                <button onClick={handleSend} className="p-1.5 bg-blue-500 rounded-full text-white hover:bg-blue-600 transition-colors">
                                    <Send size={16} fill="currentColor" />
                                </button>
                            ) : (
                                <div className="flex gap-1 text-gray-400">
                                    <button className="p-2 hover:text-gray-600"><Mic size={20} /></button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center opacity-50">
                    Select a conversation
                </div>
            )}
        </div>
    );
};
