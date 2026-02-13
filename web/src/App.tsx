
import React, { useEffect, useState } from 'react';
import MainLayout from './components/Layout/MainLayout';
import { useChatStore } from './store';
import { getMessages, getFiles } from './api';
import type { Message } from './types';

function App() {
  const { user, setUser, currentRoom, addMessage, setMessages, setConnected, setSocket, setFiles } = useChatStore();
  const [username, setUsername] = useState('');

  // Auto-login check is handled by Zustand persist, 
  // we just need to make sure we don't show login if user exists.
  // The existing logic `if (!user)` handles it, but we might want to verify token/session if we had one.
  // For now, simple persistence is enough.

  const socketRef = React.useRef<WebSocket | null>(null);

  // WebSocket Connection
  useEffect(() => {
    if (!user) return;

    // The cleanup function of the previous effect (or manual close) might trigger onclose
    // We want to ensure we don't clear the new socket if the old one closes.

    // Construct new URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/ws?username=${encodeURIComponent(user.name)}&room_id=${currentRoom}`;
    console.log('Connecting to:', wsUrl);

    // Close existing socket if any (safety check, though cleanup should have handled it)
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log('Connected to WS', wsUrl);
      if (socketRef.current === ws) {
        setConnected(true);
        setSocket(ws);
      }
    };

    ws.onclose = (event) => {
      console.log('Disconnected from WS', event.code, event.reason);
      if (socketRef.current === ws) {
        setConnected(false);
        setSocket(null);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
      if (socketRef.current === ws) {
        setConnected(false);
      }
    };

    ws.onmessage = (event) => {
      const msg: Message = JSON.parse(event.data);
      addMessage(msg);

      // If the message contains a file, refresh the file list
      if (msg.Type === 'file' || msg.Type === 'image') {
        getFiles(currentRoom).then(setFiles).catch(console.error);
      }
    };

    return () => {
      // Cleanup: close the socket
      if (socketRef.current) {
        console.log('Closing socket for cleanup:', wsUrl);
        socketRef.current.close();
        // Important: we don't nullify socketRef.current here because the next effect
        // might run immediately and we want onclose to know it's "old".
        // Actually, if we set it to null here, onclose of THIS socket will see null != ws.
        // So setting it to null is correct to prevent onclose from clearing the NEW socket's state
        // if the new socket hasn't been created yet?
        // Wait, if we set it to null, then onclose checks (null === ws) -> False.
        // So state won't be cleared.
        // But we WANT state to be cleared if we are just unmounting?
        // If we are switching rooms, next effect runs immediately and sets socketRef.current = newWs.
        // So onclose of old socket sees (newWs === oldWs) -> False.
        // This is safe.
        // BUT, what if there is a gap?
        // If we set socketRef.current = null here, then onclose sees (null === ws) -> False.
        // So setSocket(null) is NOT called.
        // Then state remains "Connected" (true) with "Socket" (old socket object) in the store?
        // No, setSocket(newWs) will overwrite it eventually.
        // But what if connection fails?
        // It's safer to rely on the closures consistency.
      }
    };
  }, [user, currentRoom]); // Reconnect if user or room changes

  // Fetch initial messages
  useEffect(() => {
    if (user) {
      getMessages(currentRoom).then(setMessages).catch(console.error);
    }
  }, [user, currentRoom]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setUser({ id: Date.now().toString(), name: username });
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-xl w-96 space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-800">Welcome to LAN Chat</h1>
            <p className="text-gray-500 text-sm mt-2">Enter your name to join</p>
          </div>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            placeholder="Username"
            autoFocus
          />
          <button
            type="submit"
            disabled={!username.trim()}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Join Chat
          </button>
        </form>
      </div>
    );
  }

  return (
    <MainLayout />
  );
}

export default App;
