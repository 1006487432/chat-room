import { useChatStore } from '../../store';
import { Users } from 'lucide-react';

const OnlineUsers = () => {
    const { onlineUsers } = useChatStore();

    if (onlineUsers.length === 0) return null;

    return (
        <div className="mt-4 border-t border-slate-800 pt-4">
            <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={12} />
                <span>Online — {onlineUsers.length}</span>
            </div>
            <div className="space-y-1 px-3">
                {onlineUsers.map((u) => (
                    <div key={u.username} className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg text-sm text-slate-300">
                        <div className="relative">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-500 to-slate-600 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                                {u.avatar ? (
                                    <img src={`/uploads/${u.avatar.split(/[/\\]/).pop()}`} alt={u.username} className="w-full h-full object-cover" />
                                ) : (
                                    u.username[0].toUpperCase()
                                )}
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
                        </div>
                        <span className="truncate">{u.username}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default OnlineUsers;
