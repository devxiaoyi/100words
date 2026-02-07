
import React, { useState } from 'react';
import { Bot, MessageCircle, X, Send, Sparkles } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { Language, Axiom } from '../types';
import { evaluateAnalogy } from '../services/geminiService';

interface FloatingFeyProps {
    lang: Language;
    currentAxiom?: Axiom;
}

const FloatingFey: React.FC<FloatingFeyProps> = ({ lang, currentAxiom }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<{sender: 'user'|'fey', text: string}[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);

    const t = TRANSLATIONS[lang];

    const handleOpen = () => {
        setIsOpen(true);
        if (messages.length === 0) {
            setMessages([{ sender: 'fey', text: currentAxiom ? `${t.feyIntro} (${currentAxiom.title})` : t.feyIntro }]);
        }
    };

    const handleSend = async () => {
        if (!input.trim()) return;
        const userMsg = input;
        setInput('');
        setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
        setIsTyping(true);

        // Simple interaction simulation using evaluation service if axiom exists
        if (currentAxiom) {
            const result = await evaluateAnalogy(currentAxiom, userMsg, lang);
            setMessages(prev => [...prev, { sender: 'fey', text: result.feedback }]);
        } else {
             // Fallback chat
            setTimeout(() => {
                setMessages(prev => [...prev, { sender: 'fey', text: "I can help you better if you open a specific concept card first!" }]);
            }, 1000);
        }
        setIsTyping(false);
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-4 w-80 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-grow origin-bottom-right">
                    <div className="bg-gray-800 p-3 flex justify-between items-center border-b border-gray-700">
                        <div className="flex items-center gap-2">
                             <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center">
                                <Bot className="w-5 h-5 text-white" />
                             </div>
                             <span className="font-bold text-white">Fey</span>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="h-64 overflow-y-auto p-4 space-y-3 bg-gray-900/90 backdrop-blur-sm">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${m.sender === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-800 text-gray-200 rounded-tl-none'}`}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-gray-800 p-3 rounded-2xl rounded-tl-none flex gap-1">
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></span>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="p-3 bg-gray-800 border-t border-gray-700 flex gap-2">
                        <input 
                            type="text" 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Type a message..."
                            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                        <button onClick={handleSend} className="p-2 bg-indigo-600 rounded-xl hover:bg-indigo-500 text-white">
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            <button 
                onClick={handleOpen}
                className={`${isOpen ? 'scale-0' : 'scale-100'} transition-transform duration-300 w-14 h-14 rounded-full bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/30 flex items-center justify-center text-white`}
            >
                <Sparkles className="w-7 h-7" />
            </button>
        </div>
    );
};

export default FloatingFey;
