import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Message, FileRecord, User, Room, QuickLink, OnlineUser } from '../types';
import { getQuickLinks, getGlobalIp } from '../api';

interface ChatState {
    user: User | null;
    messages: Message[];
    files: FileRecord[];
    connected: boolean;
    socket: WebSocket | null;
    currentRoom: string;
    rooms: Room[];
    quickLinks: QuickLink[];
    globalIp: string;
    onlineUsers: OnlineUser[];
    setUser: (user: User | null) => void;
    setMessages: (messages: Message[]) => void;
    addMessage: (message: Message) => void;
    setFiles: (files: FileRecord[]) => void;
    addFile: (file: FileRecord) => void;
    setConnected: (connected: boolean) => void;
    setSocket: (socket: WebSocket | null) => void;
    setCurrentRoom: (room: string) => void;
    setRooms: (rooms: Room[]) => void;
    addRoom: (room: Room) => void;
    setQuickLinks: (links: QuickLink[]) => void;
    setGlobalIp: (ip: string) => void;
    setOnlineUsers: (users: OnlineUser[]) => void;
    fetchGlobalData: () => Promise<void>;
    removeRoom: (roomId: string) => void;
    removeMessage: (msgId: number) => void;
}

export const useChatStore = create<ChatState>()(
    persist(
        (set) => ({
            user: null,
            messages: [],
            files: [],
            connected: false,
            socket: null,
            currentRoom: 'general',
            rooms: [],
            quickLinks: [],
            globalIp: '',
            onlineUsers: [],
            setUser: (user) => set({ user }),
            setMessages: (messages) => set({ messages }),
            addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
            setFiles: (files) => set({ files }),
            addFile: (file) => set((state) => ({ files: [file, ...state.files] })),
            setConnected: (connected) => set({ connected }),
            setSocket: (socket) => set({ socket }),
            setCurrentRoom: (currentRoom) => set({ currentRoom }),
            setRooms: (rooms) => set({ rooms }),
            addRoom: (room) => set((state) => ({ rooms: [...state.rooms, room] })),
            setQuickLinks: (links) => set({ quickLinks: links }),
            setGlobalIp: (ip) => set({ globalIp: ip }),
            setOnlineUsers: (users) => set({ onlineUsers: users }),
            removeRoom: (roomId) => set((state) => ({ rooms: state.rooms.filter(r => r.ID !== roomId) })),
            removeMessage: (msgId) => set((state) => ({ messages: state.messages.filter(m => m.ID !== msgId) })),
            fetchGlobalData: async () => {
                try {
                    const links = await getQuickLinks();
                    set({ quickLinks: links });
                    const res = await getGlobalIp();
                    set({ globalIp: res.global_ip || '' });
                } catch (error) {
                    console.error('Failed to fetch global data', error);
                }
            },
        }),
        {
            name: 'chat-storage', // unique name
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                user: state.user,
            }), // Only persist user natively
        }
    )
);
