import React, { useState } from 'react';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatStore } from '../../store';
import { Search, UploadCloud } from 'lucide-react';
import { getMessages, uploadFile } from '../../api';

const ChatArea = () => {
    const { currentRoom, setMessages, user, socket, addFile, rooms } = useChatStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const currentRoomName = rooms.find((r) => r.ID === currentRoom)?.Name || currentRoom;

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const msgs = await getMessages(currentRoom, 50, searchQuery);
            setMessages(msgs);
        } catch (error) {
            console.error('Search failed:', error);
        }
    };

    const sendMessage = (text: string, type: 'text' | 'image' | 'file' = 'text', filePath?: string) => {
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            alert('Not connected to chat server. Please check your connection.');
            return;
        }

        const msg = {
            content: text,
            type: type,
            file_path: filePath,
            avatar: user?.avatar || ''
        };
        socket.send(JSON.stringify(msg));
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const files = Array.from(e.dataTransfer.files);
        if (files.length === 0 || !user) return;

        setIsUploading(true);
        try {
            for (const file of files) {
                const uploaded = await uploadFile(file, user.name, currentRoom);
                addFile(uploaded);
                const type = uploaded.MimeType.startsWith('image/') ? 'image' : 'file';
                sendMessage(file.name, type, uploaded.Path);
            }
        } catch (error) {
            console.error('Drag upload failed:', error);
            alert('One or more files failed to upload');
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div
            className="flex-1 flex flex-col h-full bg-gray-50 relative"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm z-10">
                <div className="font-bold text-gray-800 text-lg">#{currentRoomName}</div>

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

            {isDragging && (
                <div className="absolute inset-0 z-50 bg-blue-50/90 backdrop-blur-sm border-2 border-dashed border-blue-500 m-4 rounded-3xl flex flex-col items-center justify-center pointer-events-none">
                    <UploadCloud className="w-16 h-16 text-blue-500 mb-4 animate-bounce" />
                    <h3 className="text-2xl font-bold text-blue-700">Drop files to upload</h3>
                    <p className="text-blue-500 mt-2">Release to send as `#{currentRoomName}` message</p>
                </div>
            )}
            {isUploading && (
                <div className="absolute inset-0 z-50 bg-white/50 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none">
                    <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                    <p className="mt-4 font-medium text-slate-700">Uploading files...</p>
                </div>
            )}

            <MessageList />
            <ChatInput />
        </div>
    );
};

export default ChatArea;
