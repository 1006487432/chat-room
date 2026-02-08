import axios from 'axios';
import type { Message, FileRecord, Room } from '../types';

const api = axios.create({
    baseURL: '/api',
});

export const getRooms = async (): Promise<Room[]> => {
    const response = await api.get('/rooms');
    return response.data;
};

export const createRoom = async (name: string): Promise<Room> => {
    const response = await api.post('/rooms', { name });
    return response.data;
};

export const getMessages = async (roomId: string, limit = 50, query = '') => {
    const response = await api.get<Message[]>('/messages', {
        params: { room_id: roomId, limit, q: query },
    });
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

export default api;
