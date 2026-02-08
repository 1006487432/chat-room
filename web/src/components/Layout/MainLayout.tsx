import Sidebar from '../Sidebar/Sidebar';
import FilePanel from '../FilePanel/FilePanel';
import ChatArea from '../Chat/ChatArea';

import { useChatStore } from '../../store';

const ConnectionStatus = () => {
    const { connected } = useChatStore();
    return (
        <div className={`fixed bottom-4 right-4 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg z-50 flex items-center gap-2 transition-all duration-500 ${connected ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'
            }`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
            {connected ? 'Connected' : 'Disconnected'}
        </div>
    );
};

const MainLayout = () => {
    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden relative">
            <Sidebar />
            <ChatArea />
            <FilePanel />
            <ConnectionStatus />
        </div>
    );
};

export default MainLayout;
