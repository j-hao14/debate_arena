import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, float } from "drizzle-orm/mysql-core";

// User table for authentication
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Debates table - Asian Parliamentary format
export const debates = mysqlTable("debates", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  motion: text("motion").notNull(),
  topic: varchar("topic", { length: 100 }),
  difficulty: mysqlEnum("difficulty", ["beginner", "intermediate", "advanced"]).default("intermediate"),
  format: mysqlEnum("format", ["asian_parliamentary", "british_parliamentary", "world_schools"]).default("asian_parliamentary"),
  status: mysqlEnum("status", ["setup", "in_progress", "completed", "analyzing"]).default("setup"),
  createdBy: int("createdBy").notNull(),
  governmentTeam: json("governmentTeam").$type<string[]>(),
  oppositionTeam: json("oppositionTeam").$type<string[]>(),
  winner: mysqlEnum("winner", ["government", "opposition"]),
  winMargin: float("winMargin"),
  // Room visibility and access control
  visibility: mysqlEnum("visibility", ["public", "private"]).default("private"),
  accessCode: varchar("accessCode", { length: 10 }).notNull(),
  accessCodeHash: varchar("accessCodeHash", { length: 128 }).notNull(),
  accessCodeCreatedAt: timestamp("accessCodeCreatedAt").defaultNow(),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Debate = typeof debates.$inferSelect;
export type InsertDebate = typeof debates.$inferInsert;

// Speeches table - tracks each speaker's speech
export const speeches = mysqlTable("speeches", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull(),
  speakerRole: mysqlEnum("speakerRole", [
    "pm", "lo", "dpm", "dlo", "gw", "ow", "gr", "or"
  ]).notNull(),
  speakerName: varchar("speakerName", { length: 100 }),
  team: mysqlEnum("team", ["government", "opposition"]).notNull(),
  transcript: text("transcript"),
  audioUrl: varchar("audioUrl", { length: 500 }),
  duration: int("duration"),
  startTime: timestamp("startTime"),
  endTime: timestamp("endTime"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Speech = typeof speeches.$inferSelect;
export type InsertSpeech = typeof speeches.$inferInsert;

// Arguments table - extracted from speeches
export const arguments_ = mysqlTable("arguments", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull(),
  speechId: int("speechId").notNull(),
  team: mysqlEnum("team", ["government", "opposition"]).notNull(),
  speakerRole: varchar("speakerRole", { length: 20 }).notNull(),
  type: mysqlEnum("type", ["argument", "rebuttal", "extension", "summary"]).default("argument"),
  claim: text("claim").notNull(),
  mechanism: text("mechanism"),
  impact: text("impact"),
  transcriptExcerpt: text("transcriptExcerpt"),
  qualityScore: float("qualityScore"),
  claimScore: float("claimScore"),
  mechanismScore: float("mechanismScore"),
  impactScore: float("impactScore"),
  strengths: text("strengths"),
  weaknesses: text("weaknesses"),
  isAnswered: boolean("isAnswered").default(false),
  answeredBy: varchar("answeredBy", { length: 20 }),
  answerQuality: float("answerQuality"),
  answerSummary: text("answerSummary"),
  hasViolation: boolean("hasViolation").default(false),
  violationType: varchar("violationType", { length: 100 }),
  violationDetails: text("violationDetails"),
  positionX: float("positionX"),
  positionY: float("positionY"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Argument = typeof arguments_.$inferSelect;
export type InsertArgument = typeof arguments_.$inferInsert;

// Argument relationships - for mindmap connections
export const argumentRelationships = mysqlTable("argument_relationships", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull(),
  sourceArgumentId: int("sourceArgumentId").notNull(),
  targetArgumentId: int("targetArgumentId").notNull(),
  relationshipType: mysqlEnum("relationshipType", ["supports", "rebuts", "clashes", "extends"]).notNull(),
  strength: float("strength"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ArgumentRelationship = typeof argumentRelationships.$inferSelect;
export type InsertArgumentRelationship = typeof argumentRelationships.$inferInsert;

// Debate analysis - comprehensive analysis results
export const debateAnalysis = mysqlTable("debate_analysis", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull().unique(),
  winner: mysqlEnum("winner", ["government", "opposition"]).notNull(),
  winMargin: float("winMargin").notNull(),
  winReasoning: text("winReasoning").notNull(),
  governmentStrengths: json("governmentStrengths").$type<string[]>(),
  governmentWeaknesses: json("governmentWeaknesses").$type<string[]>(),
  oppositionStrengths: json("oppositionStrengths").$type<string[]>(),
  oppositionWeaknesses: json("oppositionWeaknesses").$type<string[]>(),
  keyClashes: json("keyClashes").$type<{
    title: string;
    governmentPosition: string;
    governmentScore: number;
    oppositionPosition: string;
    oppositionScore: number;
    winner: string;
    reasoning: string;
  }[]>(),
  bestArguments: json("bestArguments").$type<{
    argumentId: number;
    claim: string;
    score: number;
    reason: string;
  }[]>(),
  unansweredArguments: json("unansweredArguments").$type<{
    argumentId: number;
    claim: string;
    team: string;
    impact: string;
  }[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DebateAnalysis = typeof debateAnalysis.$inferSelect;
export type InsertDebateAnalysis = typeof debateAnalysis.$inferInsert;

// Tone analysis reports - per participant per debate
export const toneAnalysis = mysqlTable("tone_analysis", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull(),
  speechId: int("speechId"),
  speakerRole: varchar("speakerRole", { length: 20 }).notNull(),
  speakerName: varchar("speakerName", { length: 100 }),
  team: mysqlEnum("team", ["government", "opposition"]).notNull(),
  // Emotional signals
  dominantEmotions: json("dominantEmotions").$type<{
    emotion: string;
    score: number;
    description: string;
  }[]>(),
  emotionalDistribution: json("emotionalDistribution").$type<{
    emotion: string;
    percentage: number;
  }[]>(),
  emotionalVariation: json("emotionalVariation").$type<{
    segment: string;
    emotions: { emotion: string; intensity: number }[];
  }[]>(),
  // Scores
  confidenceScore: float("confidenceScore"),
  persuasivenessScore: float("persuasivenessScore"),
  empathyScore: float("empathyScore"),
  aggressionScore: float("aggressionScore"),
  overallToneScore: float("overallToneScore"),
  // AI summary
  toneSummary: text("toneSummary"),
  recommendations: json("recommendations").$type<string[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ToneAnalysis = typeof toneAnalysis.$inferSelect;
export type InsertToneAnalysis = typeof toneAnalysis.$inferInsert;

// Debate-level tone summary
export const debateToneSummary = mysqlTable("debate_tone_summary", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull().unique(),
  overallSummary: text("overallSummary").notNull(),
  governmentToneProfile: text("governmentToneProfile"),
  oppositionToneProfile: text("oppositionToneProfile"),
  toneComparison: text("toneComparison"),
  emotionalHighlights: json("emotionalHighlights").$type<{
    speaker: string;
    moment: string;
    emotion: string;
    impact: string;
  }[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DebateToneSummary = typeof debateToneSummary.$inferSelect;
export type InsertDebateToneSummary = typeof debateToneSummary.$inferInsert;

// Room access log - for rate limiting and audit
export const roomAccessLog = mysqlTable("room_access_log", {
  id: int("id").autoincrement().primaryKey(),
  debateId: int("debateId").notNull(),
  userId: int("userId"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  success: boolean("success").default(false),
  attemptedAt: timestamp("attemptedAt").defaultNow().notNull(),
});

export type RoomAccessLog = typeof roomAccessLog.$inferSelect;
export type InsertRoomAccessLog = typeof roomAccessLog.$inferInsert;

// User statistics for progress tracking
export const userStats = mysqlTable("user_stats", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  totalDebates: int("totalDebates").default(0),
  debatesWon: int("debatesWon").default(0),
  debatesLost: int("debatesLost").default(0),
  averageScore: float("averageScore"),
  totalSpeeches: int("totalSpeeches").default(0),
  totalArguments: int("totalArguments").default(0),
  bestArgumentScore: float("bestArgumentScore"),
  favoriteRole: varchar("favoriteRole", { length: 20 }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = typeof userStats.$inferInsert;
