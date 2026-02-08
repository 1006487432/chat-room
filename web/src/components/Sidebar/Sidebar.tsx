import { useEffect } from 'react';
import { useChatStore } from '../../store';
import { Hash, LogOut, Plus } from 'lucide-react';
import { getRooms, createRoom } from '../../api';

const Sidebar = () => {
    const { user, currentRoom, setCurrentRoom, setUser, rooms, setRooms, addRoom } = useChatStore();

    useEffect(() => {
        getRooms().then((fetchedRooms) => {
            setRooms(fetchedRooms);
            // If currentRoom is generic 'general' (default state) and we have rooms,
            // switch to the first available room's ID.
            if (currentRoom === 'general' && fetchedRooms.length > 0) {
                const generalRoom = fetchedRooms.find(r => r.Name === 'General') || fetchedRooms[0];
                setCurrentRoom(generalRoom.ID);
            }
        }).catch(console.error);
    }, [setRooms, currentRoom, setCurrentRoom]);

    const handleCreateRoom = async () => {
        const name = prompt('Enter room name:');
        if (name) {
            try {
                const newRoom = await createRoom(name);
                addRoom(newRoom);
                setCurrentRoom(newRoom.ID);
            } catch (error) {
                console.error('Failed to create room:', error);
                alert('Failed to create room');
            }
        }
    };

    const handleLogout = () => {
        setUser(null);
        window.location.reload(); // Simple reload to clear state/socket
    };

    return (
        <div className="w-64 bg-slate-900 text-white flex flex-col h-full shadow-xl z-10">
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-violet-500 flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-500/20">
                        {user?.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div className="font-bold text-lg tracking-tight">{user?.name}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Online
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
                <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider flex justify-between items-center">
                    <span>Rooms</span>
                    <button
                        onClick={handleCreateRoom}
                        className="p-1 hover:bg-slate-800 rounded-md transition-colors text-slate-400 hover:text-white"
                        title="Create Room"
                    >
                        <Plus size={14} />
                    </button>
                </div>

                {rooms.map((room) => (
                    <button
                        key={room.ID}
                        onClick={() => setCurrentRoom(room.ID)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-all ${currentRoom === room.ID
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 font-medium'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                            }`}
                    >
                        <Hash size={18} className={currentRoom === room.ID ? 'text-blue-200' : 'text-slate-500'} />
                        <span className="truncate">{room.Name}</span>
                    </button>
                ))}
            </div>

            <div className="p-4 border-t border-slate-800">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm font-medium text-red-400 hover:bg-slate-800 hover:text-red-300 rounded-xl transition-all"
                >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
