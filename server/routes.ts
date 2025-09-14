import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertWhiteboardSessionSchema, 
  insertDrawingObjectSchema,
  wsMessageSchema,
  type WSMessage 
} from "@shared/schema";
import { nanoid } from "nanoid";

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  sessionId?: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Session routes
  app.post('/api/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { name } = req.body;
      
      const roomCode = nanoid(8).toUpperCase();
      const session = await storage.createSession({
        roomCode,
        name: name || "Untitled Board",
        ownerId: userId,
      });

      // Add creator as owner participant
      await storage.addParticipant({
        sessionId: session.id,
        userId,
        role: "owner",
      });

      res.json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.get('/api/sessions/room/:roomCode', isAuthenticated, async (req: any, res) => {
    try {
      const { roomCode } = req.params;
      const userId = req.user.claims.sub;
      
      const session = await storage.getSessionByRoomCode(roomCode);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      // Add user as participant if not already
      await storage.addParticipant({
        sessionId: session.id,
        userId,
        role: "editor",
      });

      // Get session with participants and objects
      const [participants, objects] = await Promise.all([
        storage.getSessionParticipants(session.id),
        storage.getSessionObjects(session.id),
      ]);

      res.json({
        session,
        participants,
        objects,
      });
    } catch (error) {
      console.error("Error fetching session:", error);
      res.status(500).json({ message: "Failed to fetch session" });
    }
  });

  app.get('/api/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessions = await storage.getUserSessions(userId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching user sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  // Drawing object routes
  app.post('/api/sessions/:sessionId/objects', isAuthenticated, async (req: any, res) => {
    try {
      const { sessionId } = req.params;
      const userId = req.user.claims.sub;
      
      const validation = insertDrawingObjectSchema.safeParse({
        ...req.body,
        sessionId,
        createdBy: userId,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid object data",
          errors: validation.error.errors 
        });
      }

      const object = await storage.createDrawingObject(validation.data);
      await storage.updateSessionActivity(sessionId);

      res.json(object);
    } catch (error) {
      console.error("Error creating drawing object:", error);
      res.status(500).json({ message: "Failed to create object" });
    }
  });

  app.put('/api/objects/:objectId', isAuthenticated, async (req: any, res) => {
    try {
      const { objectId } = req.params;
      const changes = req.body;
      
      const object = await storage.updateDrawingObject(objectId, changes);
      if (!object) {
        return res.status(404).json({ message: "Object not found" });
      }

      await storage.updateSessionActivity(object.sessionId);
      res.json(object);
    } catch (error) {
      console.error("Error updating drawing object:", error);
      res.status(500).json({ message: "Failed to update object" });
    }
  });

  app.delete('/api/objects/:objectId', isAuthenticated, async (req: any, res) => {
    try {
      const { objectId } = req.params;
      
      const object = await storage.getDrawingObject(objectId);
      if (!object) {
        return res.status(404).json({ message: "Object not found" });
      }

      await storage.deleteDrawingObject(objectId);
      await storage.updateSessionActivity(object.sessionId);

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting drawing object:", error);
      res.status(500).json({ message: "Failed to delete object" });
    }
  });

  // Create HTTP server
  const httpServer = createServer(app);
  
  // WebSocket server for real-time collaboration
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws'
  });

  // Store active connections by session
  const sessionConnections = new Map<string, Set<AuthenticatedWebSocket>>();

  wss.on('connection', (ws: AuthenticatedWebSocket) => {
    console.log('WebSocket connection established');

    ws.on('message', async (data) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        const validation = wsMessageSchema.safeParse(message);
        
        if (!validation.success) {
          ws.send(JSON.stringify({ 
            type: 'error', 
            message: 'Invalid message format' 
          }));
          return;
        }

        const validMessage = validation.data;
        
        switch (validMessage.type) {
          case 'join_session':
            ws.sessionId = validMessage.sessionId;
            
            if (!sessionConnections.has(validMessage.sessionId)) {
              sessionConnections.set(validMessage.sessionId, new Set());
            }
            sessionConnections.get(validMessage.sessionId)!.add(ws);
            
            // Broadcast user joined to other participants
            broadcastToSession(validMessage.sessionId, {
              type: 'user_joined',
              userId: ws.userId,
            }, ws);
            break;

          case 'leave_session':
            if (ws.sessionId && sessionConnections.has(ws.sessionId)) {
              sessionConnections.get(ws.sessionId)!.delete(ws);
              
              // Broadcast user left to other participants
              broadcastToSession(ws.sessionId, {
                type: 'user_left',
                userId: ws.userId,
              }, ws);
            }
            break;

          case 'cursor_move':
            // Broadcast cursor position to other users in the session
            broadcastToSession(validMessage.sessionId, {
              type: 'cursor_update',
              userId: ws.userId,
              x: validMessage.x,
              y: validMessage.y,
            }, ws);
            break;

          case 'draw_start':
          case 'draw_update':
          case 'draw_end':
          case 'object_select':
          case 'object_move':
          case 'object_delete':
            // Broadcast drawing actions to all users in the session
            broadcastToSession(validMessage.sessionId, validMessage, ws);
            break;
        }

        // Update participant activity
        if (ws.userId && ws.sessionId) {
          await storage.updateParticipantActivity(ws.sessionId, ws.userId);
        }

      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: 'Failed to process message' 
        }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      
      if (ws.sessionId && sessionConnections.has(ws.sessionId)) {
        sessionConnections.get(ws.sessionId)!.delete(ws);
        
        // Broadcast user left
        broadcastToSession(ws.sessionId, {
          type: 'user_left',
          userId: ws.userId,
        }, ws);
        
        // Clean up empty session groups
        if (sessionConnections.get(ws.sessionId)!.size === 0) {
          sessionConnections.delete(ws.sessionId);
        }
      }
    });
  });

  function broadcastToSession(sessionId: string, message: any, excludeWs?: WebSocket) {
    const connections = sessionConnections.get(sessionId);
    if (!connections) return;

    const messageStr = JSON.stringify(message);
    
    connections.forEach(ws => {
      if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  return httpServer;
}
