import { useEffect } from 'react';
import { useChatStore } from '../../store';
import { getFiles } from '../../api';
import { FileIcon, FileText, Image as ImageIcon, Download } from 'lucide-react';
import { formatBytes } from '../../utils';

const FilePanel = () => {
    const { files, setFiles, currentRoom } = useChatStore();

    useEffect(() => {
        const fetchFiles = async () => {
            try {
                const data = await getFiles(currentRoom);
                setFiles(data);
            } catch (error) {
                console.error('Failed to fetch files:', error);
            }
        };
        fetchFiles();
    }, [setFiles, currentRoom]);

    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith('image/')) return <ImageIcon size={22} className="text-purple-500" />;
        return <FileText size={22} className="text-blue-500" />;
    };

    return (
        <div className="w-80 bg-white border-l border-slate-200 flex flex-col h-full shadow-lg z-10">
            <div className="p-6 border-b border-slate-100 font-bold text-slate-800 flex items-center gap-2.5 text-lg bg-slate-50/50 backdrop-blur-sm">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                    <FileIcon size={20} />
                </div>
                Files
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
                {files.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center h-64 opacity-60">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                            <FileIcon size={32} className="text-slate-300" />
                        </div>
                        <p className="text-slate-400 text-sm">No files shared yet</p>
                    </div>
                ) : (
                    files.map((file) => (
                        <div key={file.ID} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all group duration-200 hover:border-blue-100">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3.5 overflow-hidden flex-1">
                                    <div className="p-2.5 bg-slate-50 rounded-xl group-hover:bg-blue-50 transition-colors">
                                        {getFileIcon(file.MimeType)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="font-semibold text-slate-700 text-sm truncate mb-0.5" title={file.Name}>
                                            {file.Name}
                                        </div>
                                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                                            <span>{formatBytes(file.Size)}</span>
                                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                            <span className="truncate">{file.Uploader}</span>
                                        </div>
                                    </div>
                                </div>

                                <a
                                    href={`/uploads/${file.Path.split(/[/\\]/).pop()}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0"
                                    download
                                    title="Download"
                                >
                                    <Download size={18} />
                                </a>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default FilePanel;
