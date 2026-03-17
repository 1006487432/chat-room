export interface User {
    id: string;
    name: string;
    avatar?: string;
    token?: string;
    ip?: string;
}

export interface OnlineUser {
    username: string;
    avatar: string;
    roomId: string;
}

export interface Room {
    ID: string;
    Name: string;
    CreatedAt: string;
}

export interface Message {
    ID: number;
    CreatedAt: string;
    Content: string;
    Sender: string;
    Avatar?: string;
    RoomID: string;
    Type: 'text' | 'image' | 'file' | 'system';
    FilePath?: string;
}

export interface FileRecord {
    ID: number;
    CreatedAt: string;
    Name: string;
    Size: number;
    MimeType: string;
    Path: string;
    Uploader: string;
}

export interface QuickLink {
    id: string;
    name: string;
    url: string;
    useCurrentHost: boolean; // 如果为 true，使用当前 window.location.host
    path: string; // 路径部分，如 "/api" 或 ":8080/app"
}
