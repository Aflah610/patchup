import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  AdminMetrics, AuditRow, BoundaryEventRow, ContentVersionRow, DayProgressRow, EntitlementRow, GameSessionRow,
  GameStateRow, GoalRow, JournalRow, LetterRow, MoodRow, NotificationPrefsRow, OrderStatus, PaymentOrderRow,
  PaymentTransactionRow, PreferencesRow, Profile, Repo, Role, SupportRequestRow,
} from "./types";

type UserBag = {
  prefs?: PreferencesRow;
  notif?: NotificationPrefsRow;
  progress: Record<number, DayProgressRow>;
  moods: MoodRow[];
  boundary: BoundaryEventRow[];
  goals: Record<string, GoalRow>;
  games: Record<string, GameStateRow>;
  sessions: Record<string, GameSessionRow>;
  journal: Record<string, JournalRow>;
  letters: Record<string, LetterRow>;
};

type DB = {
  profiles: Record<string, Profile>;
  keys: Record<string, string>;
  users: Record<string, UserBag>;
  orders: Record<string, PaymentOrderRow>;
  transactions: PaymentTransactionRow[];
  webhookEvents: Record<string, string>;
  entitlements: Record<string, EntitlementRow>;
  audit: AuditRow[];
  content: Record<string, ContentVersionRow>;
  support: Record<string, SupportRequestRow>;
};

const empty = (): DB => ({
  profiles: {}, keys: {}, users: {}, orders: {}, transactions: [], webhookEvents: {},
  entitlements: {}, audit: [], content: {}, support: {},
});

const now = () => new Date().toISOString();

/**
 * In-memory repository, optionally persisted to a JSON file for local dev.
 * Not for production: no concurrency control across processes.
 */
export class MemoryRepo implements Repo {
  private db: DB;
  private timer: NodeJS.Timeout | null = null;

  constructor(private file?: string) {
    this.db = empty();
    if (file && fs.existsSync(file)) {
      try {
        this.db = { ...empty(), ...JSON.parse(fs.readFileSync(file, "utf8")) };
      } catch {
        this.db = empty();
      }
    }
  }

  private persist() {
    if (!this.file) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      fs.mkdirSync(path.dirname(this.file!), { recursive: true });
      fs.writeFileSync(this.file!, JSON.stringify(this.db));
    }, 50);
  }

  private bag(userId: string): UserBag {
    return (this.db.users[userId] ??= {
      progress: {}, moods: [], boundary: [], goals: {}, games: {}, sessions: {}, journal: {}, letters: {},
    });
  }

  async upsertProfile(p: { id: string; email: string | null }) {
    const existing = this.db.profiles[p.id];
    const profile: Profile = existing
      ? { ...existing, email: p.email ?? existing.email }
      : { id: p.id, email: p.email, role: "user", createdAt: now() };
    this.db.profiles[p.id] = profile;
    this.persist();
    return profile;
  }
  async getProfile(userId: string) { return this.db.profiles[userId] ?? null; }
  async findProfileByEmail(email: string) {
    return Object.values(this.db.profiles).find((p) => p.email?.toLowerCase() === email.toLowerCase()) ?? null;
  }
  async setRole(userId: string, role: Role) {
    if (this.db.profiles[userId]) this.db.profiles[userId].role = role;
    this.persist();
  }
  async getWrappedKey(userId: string) { return this.db.keys[userId] ?? null; }
  async putWrappedKeyIfAbsent(userId: string, wrapped: string) {
    this.db.keys[userId] ??= wrapped;
    this.persist();
    return this.db.keys[userId];
  }

  async getPreferences(userId: string) { return this.bag(userId).prefs ?? null; }
  async mergePreferences(userId: string, patch: Record<string, unknown>) {
    const b = this.bag(userId);
    b.prefs = { data: { ...(b.prefs?.data ?? {}), ...patch }, updatedAt: now() };
    this.persist();
  }
  async getNotificationPrefs(userId: string) { return this.bag(userId).notif ?? null; }
  async setNotificationPrefs(userId: string, p: Omit<NotificationPrefsRow, "updatedAt">) {
    this.bag(userId).notif = { ...p, updatedAt: now() };
    this.persist();
  }

  async upsertDayProgress(userId: string, row: DayProgressRow) {
    const b = this.bag(userId);
    const prev = b.progress[row.day];
    // Never downgrade a completed day back to in_progress.
    if (prev?.status === "completed" && row.status !== "completed") {
      b.progress[row.day] = { ...prev, updatedAt: row.updatedAt };
    } else {
      b.progress[row.day] = { ...row, startedAt: prev?.startedAt ?? row.startedAt };
    }
    this.persist();
  }
  async listDayProgress(userId: string) { return Object.values(this.bag(userId).progress).sort((a, b) => a.day - b.day); }

  async addMood(userId: string, row: MoodRow) {
    const b = this.bag(userId);
    if (!b.moods.some((m) => m.id === row.id)) b.moods.push(row);
    this.persist();
  }
  async listMoods(userId: string) { return [...this.bag(userId).moods].sort((a, b) => a.createdAt.localeCompare(b.createdAt)); }
  async addBoundaryEvent(userId: string, row: BoundaryEventRow) {
    const b = this.bag(userId);
    if (!b.boundary.some((m) => m.id === row.id)) b.boundary.push(row);
    this.persist();
  }
  async deleteBoundaryEvent(userId: string, id: string) {
    const b = this.bag(userId);
    b.boundary = b.boundary.filter((e) => e.id !== id);
    this.persist();
  }
  async listBoundaryEvents(userId: string) { return [...this.bag(userId).boundary].sort((a, b) => a.createdAt.localeCompare(b.createdAt)); }
  async upsertGoal(userId: string, row: GoalRow) { this.bag(userId).goals[row.id] = row; this.persist(); }
  async deleteGoal(userId: string, id: string) { delete this.bag(userId).goals[id]; this.persist(); }
  async listGoals(userId: string) { return Object.values(this.bag(userId).goals); }

  async saveGameState(userId: string, row: GameStateRow) { this.bag(userId).games[row.game] = row; this.persist(); }
  async listGameStates(userId: string) { return Object.values(this.bag(userId).games); }
  async addGameSession(userId: string, row: GameSessionRow) { this.bag(userId).sessions[row.id] ??= row; this.persist(); }
  async listGameSessions(userId: string) { return Object.values(this.bag(userId).sessions); }

  async upsertJournal(userId: string, row: JournalRow) {
    const b = this.bag(userId);
    b.journal[row.id] = { ...row, createdAt: b.journal[row.id]?.createdAt ?? row.createdAt };
    this.persist();
  }
  async listJournal(userId: string) {
    return Object.values(this.bag(userId).journal).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async deleteJournal(userId: string, id: string) {
    const b = this.bag(userId);
    const had = !!b.journal[id];
    delete b.journal[id];
    this.persist();
    return had;
  }
  async addLetter(userId: string, row: LetterRow) { this.bag(userId).letters[row.id] ??= row; this.persist(); }
  async listLetters(userId: string) {
    return Object.values(this.bag(userId).letters).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async updateLetter(userId: string, id: string, patch: Partial<Pick<LetterRow, "archived">>) {
    const l = this.bag(userId).letters[id];
    if (!l) return false;
    Object.assign(l, patch);
    this.persist();
    return true;
  }
  async deleteLetter(userId: string, id: string) {
    const b = this.bag(userId);
    const had = !!b.letters[id];
    delete b.letters[id];
    this.persist();
    return had;
  }

  async createOrder(row: PaymentOrderRow) { this.db.orders[row.id] = row; this.persist(); }
  async getOrderByProviderId(providerOrderId: string) {
    return Object.values(this.db.orders).find((o) => o.providerOrderId === providerOrderId) ?? null;
  }
  async findOpenOrder(userId: string) {
    const cutoff = Date.now() - 30 * 60 * 1000;
    return (
      Object.values(this.db.orders)
        .filter((o) => o.userId === userId && (o.status === "created" || o.status === "attempted") && Date.parse(o.createdAt) > cutoff)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
    );
  }
  async setOrderStatus(orderId: string, status: OrderStatus) {
    const o = this.db.orders[orderId];
    if (o && o.status !== "paid") { o.status = status; o.updatedAt = now(); }
    else if (o && status === "paid") o.updatedAt = now();
    this.persist();
  }
  async recordTransaction(row: PaymentTransactionRow) {
    if (this.db.transactions.some((t) => t.providerPaymentId === row.providerPaymentId && t.kind === row.kind)) return false;
    this.db.transactions.push(row);
    this.persist();
    return true;
  }
  async listTransactions(limit = 200) {
    return this.db.transactions
      .map((t) => ({ ...t, userId: this.db.orders[t.orderId]?.userId ?? "" }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
  async markWebhookProcessed(eventId: string, type: string) {
    if (this.db.webhookEvents[eventId]) return false;
    this.db.webhookEvents[eventId] = type;
    this.persist();
    return true;
  }
  async getEntitlement(userId: string, product: string) { return this.db.entitlements[`${userId}:${product}`] ?? null; }
  async grantEntitlement(userId: string, product: string, orderId: string | null, reason: string) {
    const key = `${userId}:${product}`;
    const prev = this.db.entitlements[key];
    if (prev?.status === "active") return;
    this.db.entitlements[key] = {
      userId, product, status: "active", sourceOrderId: orderId ?? prev?.sourceOrderId ?? null,
      grantedAt: now(), revokedAt: null, reason,
    };
    this.persist();
  }
  async revokeEntitlement(userId: string, product: string, reason: string) {
    const e = this.db.entitlements[`${userId}:${product}`];
    if (e && e.status === "active") { e.status = "revoked"; e.revokedAt = now(); e.reason = reason; }
    this.persist();
  }

  async audit(row: Omit<AuditRow, "id" | "createdAt">) {
    this.db.audit.push({ ...row, id: randomUUID(), createdAt: now() });
    this.persist();
  }
  async listAudit(limit = 100) { return [...this.db.audit].reverse().slice(0, limit); }

  async metrics(product: string): Promise<AdminMetrics> {
    const totalUsers = Object.keys(this.db.profiles).length;
    const paidUsers = Object.values(this.db.entitlements).filter((e) => e.product === product && e.status === "active").length;
    const payments = this.db.transactions.filter((t) => t.kind === "payment" && t.status === "captured");
    const refunds = this.db.transactions.filter((t) => t.kind === "refund");
    const revenueCents = payments.reduce((s, t) => s + t.amountCents, 0);
    const refundedCents = refunds.reduce((s, t) => s + t.amountCents, 0);
    const dayCompletions: Record<number, number> = {};
    const reached = { day3: 0, day7: 0, day14: 0, day30: 0 };
    const gameSessions: Record<string, number> = {};
    for (const bag of Object.values(this.db.users)) {
      let max = 0;
      for (const p of Object.values(bag.progress)) {
        if (p.status === "completed") { dayCompletions[p.day] = (dayCompletions[p.day] ?? 0) + 1; max = Math.max(max, p.day); }
      }
      if (max >= 3) reached.day3++;
      if (max >= 7) reached.day7++;
      if (max >= 14) reached.day14++;
      if (max >= 30) reached.day30++;
      for (const s of Object.values(bag.sessions)) gameSessions[s.game] = (gameSessions[s.game] ?? 0) + 1;
    }
    return {
      totalUsers, paidUsers, freeUsers: totalUsers - paidUsers, revenueCents: revenueCents - refundedCents, refundedCents,
      conversionRate: totalUsers ? paidUsers / totalUsers : 0, dayCompletions, usersReachedDay: reached, gameSessions,
      openSupport: Object.values(this.db.support).filter((s) => s.status === "open").length,
    };
  }

  async listContentVersions() { return Object.values(this.db.content).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
  async saveContentVersion(row: ContentVersionRow) { this.db.content[row.id] = row; this.persist(); }
  async getPublishedContentVersion() { return Object.values(this.db.content).find((c) => c.status === "published") ?? null; }
  async publishContentVersion(id: string) {
    for (const c of Object.values(this.db.content)) if (c.status === "published") c.status = "archived";
    const c = this.db.content[id];
    if (c) { c.status = "published"; c.publishedAt = now(); }
    this.persist();
  }
  async addSupportRequest(row: SupportRequestRow) { this.db.support[row.id] = row; this.persist(); }
  async listSupportRequests() { return Object.values(this.db.support).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
  async resolveSupportRequest(id: string) {
    const s = this.db.support[id];
    if (s) { s.status = "resolved"; s.resolvedAt = now(); }
    this.persist();
  }

  async exportAll(userId: string) {
    const b = this.bag(userId);
    return {
      profile: this.db.profiles[userId] ?? null,
      preferences: b.prefs ?? null,
      notificationPreferences: b.notif ?? null,
      dayProgress: Object.values(b.progress),
      moods: b.moods,
      boundaryEvents: b.boundary,
      goals: Object.values(b.goals),
      gameStates: Object.values(b.games),
      gameSessions: Object.values(b.sessions),
      journal: Object.values(b.journal),
      letters: Object.values(b.letters),
      entitlements: Object.values(this.db.entitlements).filter((e) => e.userId === userId),
      orders: Object.values(this.db.orders).filter((o) => o.userId === userId),
    };
  }

  async deleteUser(userId: string) {
    delete this.db.users[userId];
    delete this.db.keys[userId];
    delete this.db.profiles[userId];
    // Payment records are retained (pseudonymous) for legal/accounting needs;
    // the entitlement is removed with the account.
    for (const k of Object.keys(this.db.entitlements)) if (k.startsWith(`${userId}:`)) delete this.db.entitlements[k];
    for (const s of Object.values(this.db.support)) if (s.userId === userId) s.userId = null;
    this.persist();
  }
}
