import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "./use-auth";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

interface UserStatus {
  userId: number;
  isOnline: boolean;
  username: string;
}

export function useWebSocket() {
  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Map<number, boolean>>(new Map());
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!user || wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws?userId=${user.id}`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        handleMessage(message);
      } catch (err) {
        console.error("Error parsing WebSocket message:", err);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    ws.onclose = () => {
      setIsConnected(false);
      // Reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 3000);
    };
  }, [user]);

  const handleMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case "connected":
        console.log("WebSocket connection confirmed");
        break;
      case "user_status":
        const status = message as UserStatus;
        setOnlineUsers((prev) => {
          const newMap = new Map(prev);
          newMap.set(status.userId, status.isOnline);
          return newMap;
        });
        break;
      case "notification":
        // Handle notification
        if (window.dispatchEvent) {
          window.dispatchEvent(new CustomEvent("notification", { detail: message }));
        }
        break;
      case "pong":
        // Heartbeat response
        break;
      default:
        console.log("Unknown WebSocket message type:", message.type);
    }
  }, []);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const ping = useCallback(() => {
    sendMessage({ type: "ping" });
  }, [sendMessage]);

  useEffect(() => {
    if (user) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, connect]);

  // Send ping every 30 seconds to keep connection alive
  useEffect(() => {
    if (!isConnected) return;

    const pingInterval = setInterval(() => {
      ping();
    }, 30000);

    return () => clearInterval(pingInterval);
  }, [isConnected, ping]);

  return {
    isConnected,
    onlineUsers,
    sendMessage,
  };
}

export function useUserOnlineStatus(userId: number | undefined): boolean {
  const { onlineUsers } = useWebSocket();
  
  if (!userId) return false;
  return onlineUsers.get(userId) ?? false;
}
