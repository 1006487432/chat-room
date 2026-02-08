export interface User {
    id: string;
    name: string;
    avatar?: string;
    ip?: string;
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
    RoomID: string;
    Type: 'text' | 'image' | 'file';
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
