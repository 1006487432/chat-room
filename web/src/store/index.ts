import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Message, FileRecord, User, Room } from '../types';

interface ChatState {
    user: User | null;
    messages: Message[];
    files: FileRecord[];
    connected: boolean;
    socket: WebSocket | null;
    currentRoom: string;
    rooms: Room[];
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
        }),
        {
            name: 'chat-storage', // unique name
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ user: state.user }), // Only persist user
        }
    )
);
