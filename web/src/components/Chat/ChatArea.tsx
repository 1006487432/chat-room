import React, { useState } from 'react';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatStore } from '../../store';
import { Search } from 'lucide-react';
import { getMessages } from '../../api';

const ChatArea = () => {
    const { currentRoom, setMessages } = useChatStore();
    const [searchQuery, setSearchQuery] = useState('');

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // Use API to search
            // Note: This replaces current messages view with search results
            // In a real app, you might want to overlay results or jump to message
            const msgs = await getMessages(currentRoom, 50, searchQuery);
            setMessages(msgs);
        } catch (error) {
            console.error('Search failed:', error);
        }
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-gray-50 relative">
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm z-10">
                <div className="font-bold text-gray-800 text-lg">#{currentRoom}</div>

                <form onSubmit={handleSearch} className="relative group">
                    <input
                        type="text"
                        placeholder="Search messages..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-4 py-1.5 bg-gray-100 border-transparent focus:bg-white border focus:border-blue-500 rounded-full text-sm outline-none transition-all w-48 focus:w-64"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                </form>
            </div>

            <MessageList />
            <ChatInput />
        </div>
    );
};

export default ChatArea;
