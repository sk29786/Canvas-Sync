import { useEffect, useRef, useCallback, useState } from 'react';
import { type WSMessage } from '@shared/schema';

interface UseWebSocketProps {
  sessionId: string | null;
  userId: string | null;
  onMessage?: (message: any) => void;
  onUserJoined?: (userId: string) => void;
  onUserLeft?: (userId: string) => void;
  onCursorUpdate?: (userId: string, x: number, y: number) => void;
}

export function useWebSocket({
  sessionId,
  userId,
  onMessage,
  onUserJoined,
  onUserLeft,
  onCursorUpdate,
}: UseWebSocketProps) {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    if (!sessionId || !userId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    wsRef.current = new WebSocket(wsUrl);
    
    wsRef.current.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket connected');
      
      // Join the session
      if (wsRef.current && sessionId) {
        wsRef.current.send(JSON.stringify({
          type: 'join_session',
          sessionId,
        }));
      }
    };

    wsRef.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'user_joined':
            onUserJoined?.(message.userId);
            break;
          case 'user_left':
            onUserLeft?.(message.userId);
            break;
          case 'cursor_update':
            onCursorUpdate?.(message.userId, message.x, message.y);
            break;
          default:
            onMessage?.(message);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    wsRef.current.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
      
      // Attempt to reconnect after a delay
      setTimeout(connect, 3000);
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };
  }, [sessionId, userId, onMessage, onUserJoined, onUserLeft, onCursorUpdate]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setIsConnected(false);
    }
  }, []);

  const sendMessage = useCallback((message: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const sendCursorMove = useCallback((x: number, y: number) => {
    if (sessionId) {
      sendMessage({
        type: 'cursor_move',
        sessionId,
        x,
        y,
      });
    }
  }, [sessionId, sendMessage]);

  useEffect(() => {
    if (sessionId && userId) {
      connect();
    } else {
      disconnect();
    }

    return disconnect;
  }, [sessionId, userId, connect, disconnect]);

  return {
    isConnected,
    sendMessage,
    sendCursorMove,
    disconnect,
  };
}
