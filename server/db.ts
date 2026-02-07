import { eq, desc, and, sql, gte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  debates, InsertDebate, Debate,
  speeches, InsertSpeech, Speech,
  arguments_, InsertArgument, Argument,
  argumentRelationships, InsertArgumentRelationship, ArgumentRelationship,
  debateAnalysis, InsertDebateAnalysis, DebateAnalysis,
  userStats, InsertUserStats, UserStats,
  toneAnalysis, InsertToneAnalysis, ToneAnalysis,
  debateToneSummary, InsertDebateToneSummary, DebateToneSummary,
  roomAccessLog, InsertRoomAccessLog, RoomAccessLog
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// User functions
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach(field => {
    const value = user[field];
    if (value !== undefined) {
      values[field] = value ?? null;
      updateSet[field] = value ?? null;
    }
  });

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = 'admin';
    updateSet.role = 'admin';
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// Debate functions
export async function createDebate(debate: InsertDebate): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(debates).values(debate);
  return result[0].insertId;
}

export async function getDebateById(id: number): Promise<Debate | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(debates).where(eq(debates.id, id)).limit(1);
  return result[0];
}

export async function getDebatesByUser(userId: number): Promise<Debate[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(debates).where(eq(debates.createdBy, userId)).orderBy(desc(debates.createdAt));
}

export async function updateDebate(id: number, data: Partial<InsertDebate>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(debates).set(data).where(eq(debates.id, id));
}

export async function getAllDebates(): Promise<Debate[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(debates).orderBy(desc(debates.createdAt));
}

export async function getPublicDebates(): Promise<Debate[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(debates)
    .where(eq(debates.visibility, 'public'))
    .orderBy(desc(debates.createdAt));
}

export async function getDebateByAccessCode(accessCode: string): Promise<Debate | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(debates)
    .where(eq(debates.accessCode, accessCode))
    .limit(1);
  return result[0];
}

// Speech functions
export async function createSpeech(speech: InsertSpeech): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(speeches).values(speech);
  return result[0].insertId;
}

export async function getSpeechesByDebate(debateId: number): Promise<Speech[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(speeches).where(eq(speeches.debateId, debateId));
}

export async function updateSpeech(id: number, data: Partial<InsertSpeech>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(speeches).set(data).where(eq(speeches.id, id));
}

// Argument functions
export async function createArgument(argument: InsertArgument): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(arguments_).values(argument);
  return result[0].insertId;
}

export async function getArgumentsByDebate(debateId: number): Promise<Argument[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(arguments_).where(eq(arguments_.debateId, debateId));
}

export async function updateArgument(id: number, data: Partial<InsertArgument>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(arguments_).set(data).where(eq(arguments_.id, id));
}

export async function bulkCreateArguments(args: InsertArgument[]): Promise<void> {
  const db = await getDb();
  if (!db || args.length === 0) return;
  await db.insert(arguments_).values(args);
}

// Argument Relationship functions
export async function createArgumentRelationship(rel: InsertArgumentRelationship): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(argumentRelationships).values(rel);
  return result[0].insertId;
}

export async function getRelationshipsByDebate(debateId: number): Promise<ArgumentRelationship[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(argumentRelationships).where(eq(argumentRelationships.debateId, debateId));
}

export async function bulkCreateRelationships(rels: InsertArgumentRelationship[]): Promise<void> {
  const db = await getDb();
  if (!db || rels.length === 0) return;
  await db.insert(argumentRelationships).values(rels);
}

// Debate Analysis functions
export async function createDebateAnalysis(analysis: InsertDebateAnalysis): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(debateAnalysis).values(analysis);
  return result[0].insertId;
}

export async function getDebateAnalysis(debateId: number): Promise<DebateAnalysis | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(debateAnalysis).where(eq(debateAnalysis.debateId, debateId)).limit(1);
  return result[0];
}

export async function updateDebateAnalysis(debateId: number, data: Partial<InsertDebateAnalysis>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(debateAnalysis).set(data).where(eq(debateAnalysis.debateId, debateId));
}

// Tone Analysis functions
export async function createToneAnalysis(tone: InsertToneAnalysis): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(toneAnalysis).values(tone);
  return result[0].insertId;
}

export async function getToneAnalysisByDebate(debateId: number): Promise<ToneAnalysis[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(toneAnalysis).where(eq(toneAnalysis.debateId, debateId));
}

export async function clearToneAnalysis(debateId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(toneAnalysis).where(eq(toneAnalysis.debateId, debateId));
  await db.delete(debateToneSummary).where(eq(debateToneSummary.debateId, debateId));
}

export async function createDebateToneSummary(summary: InsertDebateToneSummary): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(debateToneSummary).values(summary);
  return result[0].insertId;
}

export async function getDebateToneSummary(debateId: number): Promise<DebateToneSummary | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(debateToneSummary).where(eq(debateToneSummary.debateId, debateId)).limit(1);
  return result[0];
}

// Room Access Log functions
export async function logRoomAccess(log: InsertRoomAccessLog): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(roomAccessLog).values(log);
}

export async function getRecentAccessAttempts(debateId: number, ipAddress: string, windowMinutes: number = 15): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000);
  const result = await db.select({ count: sql<number>`count(*)` })
    .from(roomAccessLog)
    .where(and(
      eq(roomAccessLog.debateId, debateId),
      eq(roomAccessLog.ipAddress, ipAddress),
      eq(roomAccessLog.success, false),
      gte(roomAccessLog.attemptedAt, windowStart)
    ));
  return result[0]?.count ?? 0;
}

// User Stats functions
export async function getOrCreateUserStats(userId: number): Promise<UserStats> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db.select().from(userStats).where(eq(userStats.userId, userId)).limit(1);
  if (existing[0]) return existing[0];
  
  await db.insert(userStats).values({ userId });
  const result = await db.select().from(userStats).where(eq(userStats.userId, userId)).limit(1);
  return result[0]!;
}

export async function updateUserStats(userId: number, data: Partial<InsertUserStats>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(userStats).set(data).where(eq(userStats.userId, userId));
}

export async function incrementUserDebateCount(userId: number, won: boolean): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  if (won) {
    await db.update(userStats)
      .set({ 
        totalDebates: sql`${userStats.totalDebates} + 1`,
        debatesWon: sql`${userStats.debatesWon} + 1`
      })
      .where(eq(userStats.userId, userId));
  } else {
    await db.update(userStats)
      .set({ 
        totalDebates: sql`${userStats.totalDebates} + 1`,
        debatesLost: sql`${userStats.debatesLost} + 1`
      })
      .where(eq(userStats.userId, userId));
  }
}

// Clear arguments and relationships for re-analysis
export async function clearDebateArguments(debateId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(argumentRelationships).where(eq(argumentRelationships.debateId, debateId));
  await db.delete(arguments_).where(eq(arguments_.debateId, debateId));
}

export async function clearDebateAnalysis(debateId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(debateAnalysis).where(eq(debateAnalysis.debateId, debateId));
}
