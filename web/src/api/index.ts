import axios from 'axios';
import type { Message, FileRecord, Room } from '../types';

const api = axios.create({
    baseURL: '/api',
});

// Add auth token to all requests
api.interceptors.request.use((config) => {
    const stored = localStorage.getItem('chat-storage');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            const token = parsed?.state?.user?.token;
            if (token) {
                config.headers.Authorization = token;
            }
        } catch { /* ignore */ }
    }
    return config;
});

// Handle 401 responses - clear user and reload
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && !error.config?.url?.includes('/login')) {
            localStorage.removeItem('chat-storage');
            window.location.reload();
        }
        return Promise.reject(error);
    }
);

export const getRooms = async (): Promise<Room[]> => {
    const response = await api.get('/rooms');
    return response.data;
};

export const createRoom = async (name: string): Promise<Room> => {
    const response = await api.post('/rooms', { name });
    return response.data;
};

export const deleteRoom = async (id: string) => {
    const response = await api.delete(`/rooms/${id}`);
    return response.data;
};

export const getMessages = async (roomId: string, limit = 50, query = '', beforeId?: number) => {
    const response = await api.get<Message[]>('/messages', {
        params: { room_id: roomId, limit, q: query, before_id: beforeId },
    });
    return response.data;
};

export const deleteMessage = async (id: number) => {
    const response = await api.delete(`/messages/${id}`);
    return response.data;
};

export const getFiles = async (roomId: string) => {
    const response = await api.get<FileRecord[]>('/files', {
        params: { room_id: roomId }
    });
    return response.data;
};

export const uploadFile = async (file: File, uploader: string, roomId: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('uploader', uploader);
    formData.append('room_id', roomId);
    const response = await api.post<FileRecord>('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

export const loginUser = async (username: string, password: string, avatar?: string) => {
    const response = await api.post('/login', { username, password, avatar });
    return response.data;
};

// Global Setting APIs
export const getGlobalIp = async () => {
    const response = await api.get<{ global_ip: string }>('/global_ip');
    return response.data;
};

export const updateGlobalIp = async (ip: string) => {
    const response = await api.put<{ status: string }>('/global_ip', { ip });
    return response.data;
};

// QuickLinks APIs
export const getQuickLinks = async () => {
    const response = await api.get<any[]>('/quicklinks');
    return response.data;
};

export const addQuickLinkApi = async (link: any) => {
    const response = await api.post('/quicklinks', link);
    return response.data;
};

export const updateQuickLinkApi = async (id: string, updates: any) => {
    const response = await api.put(`/quicklinks/${id}`, updates);
    return response.data;
};

export const deleteQuickLinkApi = async (id: string) => {
    const response = await api.delete(`/quicklinks/${id}`);
    return response.data;
};

export default api;
