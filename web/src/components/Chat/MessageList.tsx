import { useEffect, useRef, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../../store';
import { formatTime } from '../../utils';
import { FileIcon, Download, X, Trash2 } from 'lucide-react';
import { getMessages, deleteMessage } from '../../api';

const MessageList = () => {
    const { messages, user, currentRoom, setMessages } = useChatStore();
    const bottomRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const shouldAutoScroll = useRef(true);

    // Auto-scroll on new messages (only if already at bottom)
    useEffect(() => {
        if (shouldAutoScroll.current) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    // Check if user is near bottom
    const handleScroll = useCallback(() => {
        if (!listRef.current) return;
        const { scrollTop, scrollHeight, clientHeight } = listRef.current;
        shouldAutoScroll.current = scrollHeight - scrollTop - clientHeight < 100;
    }, []);

    // Load older messages
    const loadMore = async () => {
        if (loadingMore || !hasMore || messages.length === 0) return;
        setLoadingMore(true);
        try {
            const oldestId = messages[0]?.ID;
            const older = await getMessages(currentRoom, 50, '', oldestId);
            if (older.length === 0) {
                setHasMore(false);
            } else {
                // Preserve scroll position
                const el = listRef.current;
                const prevHeight = el?.scrollHeight || 0;
                setMessages([...older, ...messages]);
                requestAnimationFrame(() => {
                    if (el) el.scrollTop = el.scrollHeight - prevHeight;
                });
            }
        } catch (error) {
            console.error('Failed to load more:', error);
        } finally {
            setLoadingMore(false);
        }
    };

    // Reset hasMore when room changes
    useEffect(() => {
        setHasMore(true);
        shouldAutoScroll.current = true;
    }, [currentRoom]);

    const handleDelete = async (msgId: number) => {
        if (!confirm('确定删除这条消息？')) return;
        try {
            await deleteMessage(msgId);
        } catch (error) {
            console.error('Failed to delete message:', error);
        }
    };

    return (
        <>
            <div
                ref={listRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 relative"
            >
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{ backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
                </div>

                {/* Load More Button */}
                {hasMore && messages.length > 0 && (
                    <div className="text-center relative z-10">
                        <button
                            onClick={loadMore}
                            disabled={loadingMore}
                            className="text-xs text-slate-400 hover:text-blue-500 transition-colors px-4 py-2 rounded-full bg-white border border-slate-200 shadow-sm hover:shadow disabled:opacity-50"
                        >
                            {loadingMore ? '加载中...' : '加载更多历史消息'}
                        </button>
                    </div>
                )}

                {messages.map((msg, index) => {
                    const isMe = msg.Sender === user?.name;
                    const showAvatar = index === 0 || messages[index - 1].Sender !== msg.Sender;

                    return (
                        <div key={msg.ID} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''} group`}>
                            {showAvatar ? (
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-md ${isMe
                                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                                    : 'bg-gradient-to-br from-slate-400 to-slate-500'
                                    } overflow-hidden`}>
                                    {msg.Avatar ? (
                                        <img src={`/uploads/${msg.Avatar.split(/[/\\]/).pop()}`} alt={msg.Sender} className="w-full h-full object-cover" />
                                    ) : (
                                        msg.Sender[0].toUpperCase()
                                    )}
                                </div>
                            ) : (
                                <div className="w-10 shrink-0" />
                            )}

                            <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                                {showAvatar && (
                                    <span className={`text-xs text-slate-400 mb-1 px-1 ${isMe ? 'text-right' : 'text-left'}`}>
                                        {msg.Sender}
                                    </span>
                                )}

                                <div className={`relative px-5 py-3 shadow-sm transition-all hover:shadow-md ${isMe
                                    ? 'bg-blue-600 text-white rounded-2xl rounded-tr-none'
                                    : 'bg-white text-slate-700 border border-slate-100 rounded-2xl rounded-tl-none'
                                    }`}>
                                    {/* Delete button */}
                                    {isMe && (
                                        <button
                                            onClick={() => handleDelete(msg.ID)}
                                            className="absolute -top-2 -left-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-600"
                                            title="删除消息"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    )}

                                    {msg.Type === 'text' && (
                                        <div className={`prose prose-sm max-w-none ${isMe ? 'prose-invert' : 'prose-slate'}`}>
                                            <ReactMarkdown>{msg.Content}</ReactMarkdown>
                                        </div>
                                    )}

                                    {msg.Type === 'image' && (
                                        <div className="relative group/image overflow-hidden rounded-lg">
                                            <img
                                                src={`/uploads/${msg.FilePath?.split(/[/\\]/).pop()}`}
                                                alt="Shared image"
                                                className="max-h-80 object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                                                onClick={() => setLightboxSrc(`/uploads/${msg.FilePath?.split(/[/\\]/).pop()}`)}
                                            />
                                        </div>
                                    )}

                                    {msg.Type === 'file' && (
                                        <div className={`flex items-center gap-3 p-3 rounded-lg ${isMe ? 'bg-blue-700/50' : 'bg-slate-50 border border-slate-100'}`}>
                                            <div className={`p-2 rounded-lg ${isMe ? 'bg-white/20' : 'bg-white shadow-sm'}`}>
                                                <FileIcon size={20} className={isMe ? 'text-white' : 'text-blue-500'} />
                                            </div>
                                            <div>
                                                <div className="text-sm font-medium truncate max-w-[150px]">
                                                    {msg.Content}
                                                </div>
                                                <a
                                                    href={`/uploads/${msg.FilePath?.split(/[/\\]/).pop()}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={`text-xs hover:underline flex items-center gap-1 ${isMe ? 'text-blue-100' : 'text-blue-600'}`}
                                                    download
                                                >
                                                    Download <Download size={12} />
                                                </a>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <span className={`text-[10px] text-slate-400 mt-1.5 px-1 opacity-0 group-hover:opacity-100 transition-opacity`}>
                                    {formatTime(msg.CreatedAt)}
                                </span>
                            </div>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            {/* Image Lightbox */}
            {lightboxSrc && (
                <div
                    className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-8"
                    onClick={() => setLightboxSrc(null)}
                >
                    <button
                        className="absolute top-6 right-6 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors"
                        onClick={() => setLightboxSrc(null)}
                    >
                        <X size={24} />
                    </button>
                    <img
                        src={lightboxSrc}
                        alt="Preview"
                        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    />
                    <a
                        href={lightboxSrc}
                        download
                        className="absolute bottom-6 right-6 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm flex items-center gap-2 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Download size={16} /> 下载
                    </a>
                </div>
            )}
        </>
    );
};

export default MessageList;
