import React, { createContext, useEffect, useState, useContext } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    // In production, define backend URL (e.g. process.env.VITE_BACKEND_URL or empty string for proxy)
    const socketInstance = 
    io(import.meta.env.VITE_API_URL || '/', {
      autoConnect: false
});


    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket) {
      if (user) {
        socket.connect();
        
        // Retrieve token and authenticate socket connection
        const token = localStorage.getItem('resqmeal_token');
        if (token) {
          socket.emit('AUTHENTICATE', { token });
        }
      } else {
        socket.disconnect();
      }
    }
  }, [socket, user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
