import React, { useState, useRef } from 'react';
import { Send, Paperclip } from 'lucide-react';
import { useChatStore } from '../../store';
import { uploadFile } from '../../api';

const ChatInput = () => {
    const [content, setContent] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const { user, socket, addFile, currentRoom } = useChatStore();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const sendMessage = (text: string, type: 'text' | 'image' | 'file' = 'text', filePath?: string) => {
        console.log('Attempting to send:', text, 'Socket State:', socket?.readyState);
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            console.error('Socket not open');
            alert('Not connected to chat server. Please check your connection.');
            return;
        }

        // Room ID is determined by server based on connection
        const msg = {
            content: text,
            type: type,
            file_path: filePath,
            avatar: user?.avatar || ''
        };
        console.log('Sending payload:', msg);
        socket.send(JSON.stringify(msg));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || !user) return;

        sendMessage(content);
        setContent('');
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);
        try {
            const uploaded = await uploadFile(file, user.name, currentRoom);

            // Optimistically add to store so it appears in FilePanel immediately
            addFile(uploaded);

            // Determine type based on MIME
            const type = uploaded.MimeType.startsWith('image/') ? 'image' : 'file';
            sendMessage(file.name, type, uploaded.Path);

        } catch (error) {
            console.error('Upload failed:', error);
            alert('Upload failed');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <div className="p-5 bg-white border-t border-slate-100 shadow-sm relative z-20">
            <form onSubmit={handleSubmit} className="flex gap-3 items-end max-w-5xl mx-auto">
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleFileSelect}
                />

                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all duration-200"
                    disabled={isUploading}
                    title="Attach file"
                >
                    <Paperclip size={22} className={isUploading ? 'animate-pulse' : ''} />
                </button>

                <div className="flex-1 relative">
                    <input
                        type="text"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={isUploading ? "Uploading file..." : "Type a message..."}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all placeholder-slate-400 text-slate-700 shadow-inner"
                        disabled={isUploading}
                    />
                </div>

                <button
                    type="submit"
                    disabled={!content.trim() || isUploading}
                    className="p-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
                >
                    <Send size={20} className={content.trim() ? 'ml-0.5' : ''} />
                </button>
            </form>
        </div>
    );
};

export default ChatInput;
