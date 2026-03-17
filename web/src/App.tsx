
import React, { useEffect, useState, useRef, useCallback } from 'react';
import MainLayout from './components/Layout/MainLayout';
import { useChatStore } from './store';
import { getMessages, getFiles, uploadFile, loginUser } from './api';
import type { Message } from './types';
import { UploadCloud } from 'lucide-react';

function App() {
  const { user, setUser, currentRoom, addMessage, setMessages, setConnected, setSocket, setFiles } = useChatStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const maxReconnectDelay = 30000;

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  // WebSocket Connection with auto-reconnect
  useEffect(() => {
    if (!user) return;

    let unmounted = false;

    const connect = () => {
      if (unmounted) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/ws?username=${encodeURIComponent(user.name)}&room_id=${currentRoom}&avatar=${encodeURIComponent(user.avatar || '')}&token=${encodeURIComponent(user.token || '')}`;
      console.log('Connecting to:', wsUrl);

      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        if (unmounted || socketRef.current !== ws) return;
        console.log('Connected to WS', wsUrl);
        reconnectAttemptRef.current = 0;
        setConnected(true);
        setSocket(ws);
      };

      ws.onclose = (event) => {
        console.log('Disconnected from WS', event.code, event.reason);
        if (unmounted || socketRef.current !== ws) return;
        setConnected(false);
        setSocket(null);

        // Auto-reconnect with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptRef.current), maxReconnectDelay);
        reconnectAttemptRef.current++;
        console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttemptRef.current})...`);
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = (error) => {
        console.error('WebSocket Error:', error);
        if (unmounted || socketRef.current !== ws) return;
        setConnected(false);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        if (msg.Type === 'system') {
          if (msg.Content === 'QUICKLINKS_UPDATED' || msg.Content === 'GLOBAL_IP_UPDATED') {
            useChatStore.getState().fetchGlobalData();
            return;
          }
          if (msg.Content === 'ONLINE_USERS' && msg.Users) {
            useChatStore.getState().setOnlineUsers(msg.Users);
            return;
          }
          if (msg.Content === 'MESSAGE_DELETED' && msg.MessageID) {
            useChatStore.getState().removeMessage(msg.MessageID);
            return;
          }
        }

        addMessage(msg as Message);

        // Desktop notification for messages from others
        if (msg.Sender !== user.name && msg.Type !== 'system' && document.hidden) {
          if (Notification.permission === 'granted') {
            const body = msg.Type === 'text' ? msg.Content : `shared a ${msg.Type}`;
            new Notification(`${msg.Sender}`, { body, icon: '/favicon.ico' });
          }
        }

        if (msg.Type === 'file' || msg.Type === 'image') {
          getFiles(currentRoom).then(setFiles).catch(console.error);
        }
      };
    };

    connect();

    return () => {
      unmounted = true;
      clearReconnectTimer();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [user, currentRoom]);

  // Request notification permission
  useEffect(() => {
    if (user && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [user]);

  // Fetch initial messages and global data
  useEffect(() => {
    if (user) {
      getMessages(currentRoom).then(setMessages).catch(console.error);
      useChatStore.getState().fetchGlobalData();
    }
  }, [user, currentRoom]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (username.trim() && password.trim()) {
      setIsLoggingIn(true);
      try {
        const data = await loginUser(username.trim(), password.trim(), avatar);
        setUser({ id: data.id.toString(), name: data.username, avatar: data.avatar, token: data.token });
      } catch (error: any) {
        console.error('Login error:', error);
        setLoginError(error.response?.data?.error || 'Login failed. Please verify credentials.');
      } finally {
        setIsLoggingIn(false);
      }
    }
  };

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      // Use "system" as room_id for general uploads like avatar
      const uploaded = await uploadFile(file, 'system', 'system');
      setAvatar(uploaded.Path);
    } catch (error) {
      console.error('Avatar upload failed:', error);
      alert('Avatar upload failed');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-xl w-96 space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-800">Welcome to LAN Chat</h1>
            <p className="text-gray-500 text-sm mt-2">Enter your name, password and optionally set an avatar</p>
          </div>
          {loginError && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg text-center font-medium border border-red-100">
              {loginError}
            </div>
          )}
          <div className="flex flex-col items-center gap-3">
            <label className="cursor-pointer group relative flex flex-col items-center">
              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarSelect} disabled={isUploadingAvatar || isLoggingIn} />
              <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300 group-hover:border-blue-500 transition-colors overflow-hidden">
                {avatar ? (
                  <img src={`/uploads/${avatar.split(/[/\\]/).pop()}`} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <UploadCloud className="text-gray-400 group-hover:text-blue-500" size={24} />
                )}
              </div>
              <span className="text-xs text-gray-500 mt-2">
                {isUploadingAvatar ? 'Uploading...' : 'Set Avatar'}
              </span>
            </label>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              placeholder="Username"
              autoFocus
              disabled={isLoggingIn}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              placeholder="Password"
              disabled={isLoggingIn}
            />
          </div>
          <button
            type="submit"
            disabled={!username.trim() || !password.trim() || isLoggingIn || isUploadingAvatar}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoggingIn ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Logging in...
              </>
            ) : (
              'Join Chat'
            )}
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
