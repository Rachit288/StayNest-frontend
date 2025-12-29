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
  const { user } = useAuth();

  useEffect(() => {
    // 1. Only connect if user is logged in
    if (!user) {
        if (socket) {
            socket.disconnect();
            setSocket(null);
            setIsConnected(false);
        }
        return;
    }

    // 2. Initialize Socket Connection
    // We pass the userId so the backend knows who this socket belongs to
    const socketInstance = io("http://localhost:8080", {
        query: { userId: user._id } 
    });

    socketInstance.on('connect', () => {
        console.log("Connected to Real-Time Server:", socketInstance.id);
        setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
        setIsConnected(false);
    });

    // 3. Global Listener for "Push Notifications" (Toast)
    socketInstance.on('receive_notification', (data) => {
        // Play a sound (optional)
        // const audio = new Audio('/sounds/ping.mp3');
        // audio.play();

        // Show Toast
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
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};