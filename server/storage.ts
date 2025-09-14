import {
  users,
  whiteboardSessions,
  sessionParticipants,
  drawingObjects,
  type User,
  type UpsertUser,
  type WhiteboardSession,
  type InsertWhiteboardSession,
  type SessionParticipant,
  type InsertSessionParticipant,
  type DrawingObject,
  type InsertDrawingObject,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Whiteboard session operations
  createSession(session: InsertWhiteboardSession): Promise<WhiteboardSession>;
  getSessionByRoomCode(roomCode: string): Promise<WhiteboardSession | undefined>;
  getSessionById(id: string): Promise<WhiteboardSession | undefined>;
  getUserSessions(userId: string): Promise<WhiteboardSession[]>;
  updateSessionActivity(sessionId: string): Promise<void>;
  
  // Session participant operations
  addParticipant(participant: InsertSessionParticipant): Promise<SessionParticipant>;
  getSessionParticipants(sessionId: string): Promise<(SessionParticipant & { user: User })[]>;
  updateParticipantActivity(sessionId: string, userId: string): Promise<void>;
  removeParticipant(sessionId: string, userId: string): Promise<void>;
  
  // Drawing object operations
  createDrawingObject(object: InsertDrawingObject): Promise<DrawingObject>;
  updateDrawingObject(id: string, changes: Partial<DrawingObject>): Promise<DrawingObject | undefined>;
  deleteDrawingObject(id: string): Promise<void>;
  getSessionObjects(sessionId: string): Promise<DrawingObject[]>;
  getDrawingObject(id: string): Promise<DrawingObject | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Whiteboard session operations
  async createSession(sessionData: InsertWhiteboardSession): Promise<WhiteboardSession> {
    const [session] = await db
      .insert(whiteboardSessions)
      .values(sessionData)
      .returning();
    return session;
  }

  async getSessionByRoomCode(roomCode: string): Promise<WhiteboardSession | undefined> {
    const [session] = await db
      .select()
      .from(whiteboardSessions)
      .where(eq(whiteboardSessions.roomCode, roomCode));
    return session;
  }

  async getSessionById(id: string): Promise<WhiteboardSession | undefined> {
    const [session] = await db
      .select()
      .from(whiteboardSessions)
      .where(eq(whiteboardSessions.id, id));
    return session;
  }

  async getUserSessions(userId: string): Promise<WhiteboardSession[]> {
    return await db
      .select()
      .from(whiteboardSessions)
      .where(eq(whiteboardSessions.ownerId, userId))
      .orderBy(desc(whiteboardSessions.updatedAt));
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    await db
      .update(whiteboardSessions)
      .set({ updatedAt: new Date() })
      .where(eq(whiteboardSessions.id, sessionId));
  }

  // Session participant operations
  async addParticipant(participantData: InsertSessionParticipant): Promise<SessionParticipant> {
    const [participant] = await db
      .insert(sessionParticipants)
      .values(participantData)
      .onConflictDoNothing()
      .returning();
    return participant;
  }

  async getSessionParticipants(sessionId: string): Promise<(SessionParticipant & { user: User })[]> {
    return await db
      .select({
        id: sessionParticipants.id,
        sessionId: sessionParticipants.sessionId,
        userId: sessionParticipants.userId,
        role: sessionParticipants.role,
        joinedAt: sessionParticipants.joinedAt,
        lastActiveAt: sessionParticipants.lastActiveAt,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(sessionParticipants)
      .innerJoin(users, eq(sessionParticipants.userId, users.id))
      .where(eq(sessionParticipants.sessionId, sessionId));
  }

  async updateParticipantActivity(sessionId: string, userId: string): Promise<void> {
    await db
      .update(sessionParticipants)
      .set({ lastActiveAt: new Date() })
      .where(
        and(
          eq(sessionParticipants.sessionId, sessionId),
          eq(sessionParticipants.userId, userId)
        )
      );
  }

  async removeParticipant(sessionId: string, userId: string): Promise<void> {
    await db
      .delete(sessionParticipants)
      .where(
        and(
          eq(sessionParticipants.sessionId, sessionId),
          eq(sessionParticipants.userId, userId)
        )
      );
  }

  // Drawing object operations
  async createDrawingObject(objectData: InsertDrawingObject): Promise<DrawingObject> {
    const [object] = await db
      .insert(drawingObjects)
      .values(objectData)
      .returning();
    return object;
  }

  async updateDrawingObject(id: string, changes: Partial<DrawingObject>): Promise<DrawingObject | undefined> {
    const [object] = await db
      .update(drawingObjects)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(drawingObjects.id, id))
      .returning();
    return object;
  }

  async deleteDrawingObject(id: string): Promise<void> {
    await db
      .delete(drawingObjects)
      .where(eq(drawingObjects.id, id));
  }

  async getSessionObjects(sessionId: string): Promise<DrawingObject[]> {
    return await db
      .select()
      .from(drawingObjects)
      .where(
        and(
          eq(drawingObjects.sessionId, sessionId),
          eq(drawingObjects.isVisible, true)
        )
      )
      .orderBy(drawingObjects.zIndex, drawingObjects.createdAt);
  }

  async getDrawingObject(id: string): Promise<DrawingObject | undefined> {
    const [object] = await db
      .select()
      .from(drawingObjects)
      .where(eq(drawingObjects.id, id));
    return object;
  }
}

export const storage = new DatabaseStorage();
