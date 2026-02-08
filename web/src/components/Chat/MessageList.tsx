import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../../store';
import { formatTime } from '../../utils';
import { FileIcon, Download } from 'lucide-react';

const MessageList = () => {
    const { messages, user } = useChatStore();
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 relative">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
                style={{ backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
            </div>

            {messages.map((msg, index) => {
                const isMe = msg.Sender === user?.name;
                const showAvatar = index === 0 || messages[index - 1].Sender !== msg.Sender;

                return (
                    <div key={msg.ID} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''} group`}>
                        {showAvatar ? (
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-md ${isMe
                                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                                    : 'bg-gradient-to-br from-slate-400 to-slate-500'
                                }`}>
                                {msg.Sender[0].toUpperCase()}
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

                            <div className={`px-5 py-3 shadow-sm transition-all hover:shadow-md ${isMe
                                ? 'bg-blue-600 text-white rounded-2xl rounded-tr-none'
                                : 'bg-white text-slate-700 border border-slate-100 rounded-2xl rounded-tl-none'
                                }`}>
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
                                            onClick={() => window.open(`/uploads/${msg.FilePath?.split(/[/\\]/).pop()}`, '_blank')}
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
    );
};

export default MessageList;
