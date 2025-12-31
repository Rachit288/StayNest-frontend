'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!socketUrl) {
      console.warn("Socket URL is not defined in environment variables.");
      return;
    }
    const socketInstance = io(socketUrl, {
      query: { userId: user._id },
      withCredentials: true,
      transports: ['polling', 'websocket']
    });

    socketInstance.on('connect', () => {
      console.log("Connected to Real-Time Server:", socketInstance.id);
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('receive_notification', (data) => {
      toast(data.message, {
        icon: '🔔',
        duration: 4000,
        position: 'top-right',
        style: {
          border: '1px solid #D4AF37',
          color: '#0A1A2F',
        },
      });
    });

    setSocket(socketInstance);

    // Cleanup on unmount or logout
    return () => {
      socketInstance.disconnect();
    };
  }, [user, loading]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};