import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Whiteboard sessions
export const whiteboardSessions = pgTable("whiteboard_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomCode: varchar("room_code", { length: 10 }).unique().notNull(),
  name: varchar("name").notNull().default("Untitled Board"),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Session participants
export const sessionParticipants = pgTable("session_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => whiteboardSessions.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: varchar("role", { enum: ["owner", "editor", "viewer"] }).notNull().default("editor"),
  joinedAt: timestamp("joined_at").defaultNow(),
  lastActiveAt: timestamp("last_active_at").defaultNow(),
});

// Drawing objects on the whiteboard
export const drawingObjects = pgTable("drawing_objects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => whiteboardSessions.id, { onDelete: 'cascade' }),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  type: varchar("type", { enum: ["pen", "rectangle", "circle", "line", "text"] }).notNull(),
  x: real("x").notNull(),
  y: real("y").notNull(),
  width: real("width"),
  height: real("height"),
  strokeColor: varchar("stroke_color").notNull().default("#000000"),
  fillColor: varchar("fill_color"),
  strokeWidth: integer("stroke_width").notNull().default(2),
  data: jsonb("data"), // Additional data like text content, path points, etc.
  zIndex: integer("z_index").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ownedSessions: many(whiteboardSessions),
  participantSessions: many(sessionParticipants),
  createdObjects: many(drawingObjects),
}));

export const whiteboardSessionsRelations = relations(whiteboardSessions, ({ one, many }) => ({
  owner: one(users, {
    fields: [whiteboardSessions.ownerId],
    references: [users.id],
  }),
  participants: many(sessionParticipants),
  drawingObjects: many(drawingObjects),
}));

export const sessionParticipantsRelations = relations(sessionParticipants, ({ one }) => ({
  session: one(whiteboardSessions, {
    fields: [sessionParticipants.sessionId],
    references: [whiteboardSessions.id],
  }),
  user: one(users, {
    fields: [sessionParticipants.userId],
    references: [users.id],
  }),
}));

export const drawingObjectsRelations = relations(drawingObjects, ({ one }) => ({
  session: one(whiteboardSessions, {
    fields: [drawingObjects.sessionId],
    references: [whiteboardSessions.id],
  }),
  creator: one(users, {
    fields: [drawingObjects.createdBy],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWhiteboardSessionSchema = createInsertSchema(whiteboardSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSessionParticipantSchema = createInsertSchema(sessionParticipants).omit({
  id: true,
  joinedAt: true,
  lastActiveAt: true,
});

export const insertDrawingObjectSchema = createInsertSchema(drawingObjects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type WhiteboardSession = typeof whiteboardSessions.$inferSelect;
export type InsertWhiteboardSession = z.infer<typeof insertWhiteboardSessionSchema>;
export type SessionParticipant = typeof sessionParticipants.$inferSelect;
export type InsertSessionParticipant = z.infer<typeof insertSessionParticipantSchema>;
export type DrawingObject = typeof drawingObjects.$inferSelect;
export type InsertDrawingObject = z.infer<typeof insertDrawingObjectSchema>;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join_session"),
    sessionId: z.string(),
  }),
  z.object({
    type: z.literal("leave_session"),
    sessionId: z.string(),
  }),
  z.object({
    type: z.literal("cursor_move"),
    sessionId: z.string(),
    x: z.number(),
    y: z.number(),
  }),
  z.object({
    type: z.literal("draw_start"),
    sessionId: z.string(),
    object: insertDrawingObjectSchema,
  }),
  z.object({
    type: z.literal("draw_update"),
    sessionId: z.string(),
    objectId: z.string(),
    changes: z.record(z.any()),
  }),
  z.object({
    type: z.literal("draw_end"),
    sessionId: z.string(),
    objectId: z.string(),
  }),
  z.object({
    type: z.literal("object_select"),
    sessionId: z.string(),
    objectId: z.string(),
  }),
  z.object({
    type: z.literal("object_move"),
    sessionId: z.string(),
    objectId: z.string(),
    x: z.number(),
    y: z.number(),
  }),
  z.object({
    type: z.literal("object_delete"),
    sessionId: z.string(),
    objectId: z.string(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;
