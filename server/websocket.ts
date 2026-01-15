import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

interface UserConnection {
  userId: number;
  ws: WebSocket;
  lastPing: number;
}

class WebSocketManager {
  private wss: WebSocketServer;
  private connections: Map<number, UserConnection> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: "/ws" });
    this.setupWebSocket();
    this.startPingInterval();
  }

  private setupWebSocket() {
    this.wss.on("connection", (ws: WebSocket, req) => {
      // Extract user ID from session/cookie (simplified - in production use proper auth)
      const userId = this.extractUserIdFromRequest(req);
      
      if (!userId) {
        ws.close(1008, "Unauthorized");
        return;
      }

      // Remove old connection if exists
      const oldConnection = this.connections.get(userId);
      if (oldConnection) {
        oldConnection.ws.close();
      }

      // Add new connection
      const connection: UserConnection = {
        userId,
        ws,
        lastPing: Date.now(),
      };
      this.connections.set(userId, connection);

      // Update user online status
      this.setUserOnlineStatus(userId, true);

      // Broadcast user online status to followers
      this.broadcastUserStatus(userId, true);

      ws.on("message", async (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          await this.handleMessage(userId, data);
        } catch (err) {
          console.error("WebSocket message error:", err);
        }
      });

      ws.on("close", () => {
        this.connections.delete(userId);
        this.setUserOnlineStatus(userId, false);
        this.broadcastUserStatus(userId, false);
      });

      ws.on("pong", () => {
        const conn = this.connections.get(userId);
        if (conn) {
          conn.lastPing = Date.now();
        }
      });

      // Send initial connection confirmation
      ws.send(JSON.stringify({
        type: "connected",
        userId,
      }));
    });
  }

  private extractUserIdFromRequest(req: any): number | null {
    // In production, extract from session/cookie/JWT
    // For now, we'll use a query parameter (not secure, but for development)
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const userId = url.searchParams.get("userId");
    return userId ? parseInt(userId, 10) : null;
  }

  private async setUserOnlineStatus(userId: number, isOnline: boolean) {
    try {
      await db.update(users)
        .set({
          isOnline,
          lastSeen: new Date(),
        })
        .where(eq(users.id, userId));
    } catch (err) {
      console.error("Error updating user online status:", err);
    }
  }

  private async broadcastUserStatus(userId: number, isOnline: boolean) {
    // Get user's followers
    const user = await storage.getUser(userId);
    if (!user) return;

    // Broadcast to all connected users (in production, only to followers)
    const message = JSON.stringify({
      type: "user_status",
      userId,
      isOnline,
      username: user.username,
    });

    this.connections.forEach((conn) => {
      if (conn.userId !== userId && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(message);
      }
    });
  }

  private async handleMessage(userId: number, data: any) {
    switch (data.type) {
      case "ping":
        const conn = this.connections.get(userId);
        if (conn) {
          conn.ws.send(JSON.stringify({ type: "pong" }));
        }
        break;
      case "typing":
        // Handle typing indicator
        this.broadcastTyping(userId, data.postId || data.chatId, true);
        break;
      default:
        console.log("Unknown message type:", data.type);
    }
  }

  private broadcastTyping(userId: number, targetId: number, isTyping: boolean) {
    const message = JSON.stringify({
      type: "typing",
      userId,
      targetId,
      isTyping,
    });

    this.connections.forEach((conn) => {
      if (conn.userId !== userId && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(message);
      }
    });
  }

  public broadcastNotification(userId: number, notification: any) {
    const conn = this.connections.get(userId);
    if (conn && conn.ws.readyState === WebSocket.OPEN) {
      conn.ws.send(JSON.stringify({
        type: "notification",
        ...notification,
      }));
    }
  }

  public broadcastToGroup(groupId: number, message: any, excludeUserId?: number) {
    // In production, get group members and broadcast to them
    this.connections.forEach((conn) => {
      if (conn.userId !== excludeUserId && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(JSON.stringify({
          type: "group_message",
          groupId,
          ...message,
        }));
      }
    });
  }

  private startPingInterval() {
    this.pingInterval = setInterval(() => {
      const now = Date.now();
      this.connections.forEach((conn, userId) => {
        if (now - conn.lastPing > 60000) { // 60 seconds timeout
          conn.ws.terminate();
          this.connections.delete(userId);
          this.setUserOnlineStatus(userId, false);
          this.broadcastUserStatus(userId, false);
        } else {
          conn.ws.ping();
        }
      });
    }, 30000); // Ping every 30 seconds
  }

  public close() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }
    this.wss.close();
  }
}

let wsManager: WebSocketManager | null = null;

export function setupWebSocket(server: Server) {
  if (!wsManager) {
    wsManager = new WebSocketManager(server);
  }
  return wsManager;
}

export function getWebSocketManager() {
  return wsManager;
}
