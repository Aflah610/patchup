/**
 * Storage contract. Implemented by MemoryRepo (dev/test) and PgRepo
 * (Supabase Postgres). Every user-scoped method takes the authenticated
 * userId from the server session; it is never taken from request bodies.
 * Sensitive text arrives here already encrypted (see crypto.ts).
 */

export type Role = "user" | "admin";

export interface Profile {
  id: string;
  email: string | null;
  role: Role;
  createdAt: string;
}

export interface DayProgressRow {
  day: number;
  status: "in_progress" | "completed";
  step: number;
  oneMinute: boolean;
  contentVersion: string;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
}

export interface MoodRow {
  id: string;
  mood: number; // 1..5 self-reported
  feelings: string[];
  context: "checkin" | "day" | "pause" | "night";
  day: number | null;
  createdAt: string;
}

export interface BoundaryEventRow {
  id: string;
  type: "urge_managed" | "contact" | "checked_profile" | "necessary_contact" | "reflection";
  strategy: string | null;
  noteEnc: string | null;
  createdAt: string;
}

export interface GoalRow {
  id: string;
  textEnc: string;
  status: "active" | "done";
  createdAt: string;
  updatedAt: string;
}

export interface GameStateRow {
  game: string;
  stateEnc: string;
  updatedAt: string;
}

export interface GameSessionRow {
  id: string;
  game: string;
  day: number | null;
  completedAt: string;
}

export interface JournalRow {
  id: string;
  kind: "journal" | "reflection" | "thought_park" | "night";
  day: number | null;
  mood: number | null;
  bodyEnc: string;
  createdAt: string;
  updatedAt: string;
}

export interface LetterRow {
  id: string;
  kind: "unsent" | "future";
  recipientEnc: string;
  bodyEnc: string;
  sealedAt: string;
  opensAt: string | null;
  archived: boolean;
  createdAt: string;
}

export interface PreferencesRow {
  data: Record<string, unknown>;
  updatedAt: string;
}

export interface NotificationPrefsRow {
  enabled: boolean;
  reminderTime: string | null; // "HH:MM" local
  timezone: string | null;
  quietHours: boolean;
  updatedAt: string;
}

export type OrderStatus = "created" | "attempted" | "paid" | "failed";

export interface PaymentOrderRow {
  id: string;
  userId: string;
  provider: "razorpay" | "sandbox" | "dodo";
  providerOrderId: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransactionRow {
  id: string;
  orderId: string;
  providerPaymentId: string;
  kind: "payment" | "refund" | "dispute";
  status: string;
  amountCents: number;
  createdAt: string;
}

export type EntitlementStatus = "active" | "revoked";

export interface EntitlementRow {
  userId: string;
  product: string;
  status: EntitlementStatus;
  sourceOrderId: string | null;
  grantedAt: string;
  revokedAt: string | null;
  reason: string | null;
}

export interface AuditRow {
  id: string;
  actorId: string | null;
  action: string;
  targetUserId: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface ContentVersionRow {
  id: string;
  version: string;
  status: "draft" | "published" | "archived";
  notes: string;
  overrides: Record<string, unknown>; // day -> partial JourneyDay text overrides
  createdBy: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface SupportRequestRow {
  id: string;
  userId: string | null;
  kind: "access" | "payment" | "deletion" | "safety" | "other";
  status: "open" | "resolved";
  message: string; // users are told not to include sensitive details
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminMetrics {
  totalUsers: number;
  paidUsers: number;
  freeUsers: number;
  revenueCents: number;
  refundedCents: number;
  conversionRate: number;
  dayCompletions: Record<number, number>;
  usersReachedDay: { day3: number; day7: number; day14: number; day30: number };
  gameSessions: Record<string, number>;
  openSupport: number;
}

export interface Repo {
  // Profiles & keys
  upsertProfile(p: { id: string; email: string | null }): Promise<Profile>;
  getProfile(userId: string): Promise<Profile | null>;
  findProfileByEmail(email: string): Promise<Profile | null>;
  setRole(userId: string, role: Role): Promise<void>;
  getWrappedKey(userId: string): Promise<string | null>;
  putWrappedKeyIfAbsent(userId: string, wrapped: string): Promise<string>;

  // Preferences
  getPreferences(userId: string): Promise<PreferencesRow | null>;
  mergePreferences(userId: string, patch: Record<string, unknown>): Promise<void>;
  getNotificationPrefs(userId: string): Promise<NotificationPrefsRow | null>;
  setNotificationPrefs(userId: string, p: Omit<NotificationPrefsRow, "updatedAt">): Promise<void>;

  // Journey
  upsertDayProgress(userId: string, row: DayProgressRow): Promise<void>;
  listDayProgress(userId: string): Promise<DayProgressRow[]>;

  // Mood, boundaries, goals
  addMood(userId: string, row: MoodRow): Promise<void>;
  listMoods(userId: string): Promise<MoodRow[]>;
  addBoundaryEvent(userId: string, row: BoundaryEventRow): Promise<void>;
  deleteBoundaryEvent(userId: string, id: string): Promise<void>;
  listBoundaryEvents(userId: string): Promise<BoundaryEventRow[]>;
  upsertGoal(userId: string, row: GoalRow): Promise<void>;
  deleteGoal(userId: string, id: string): Promise<void>;
  listGoals(userId: string): Promise<GoalRow[]>;

  // Games
  saveGameState(userId: string, row: GameStateRow): Promise<void>;
  listGameStates(userId: string): Promise<GameStateRow[]>;
  addGameSession(userId: string, row: GameSessionRow): Promise<void>;
  listGameSessions(userId: string): Promise<GameSessionRow[]>;

  // Journal & letters
  upsertJournal(userId: string, row: JournalRow): Promise<void>;
  listJournal(userId: string): Promise<JournalRow[]>;
  deleteJournal(userId: string, id: string): Promise<boolean>;
  addLetter(userId: string, row: LetterRow): Promise<void>;
  listLetters(userId: string): Promise<LetterRow[]>;
  updateLetter(userId: string, id: string, patch: Partial<Pick<LetterRow, "archived">>): Promise<boolean>;
  deleteLetter(userId: string, id: string): Promise<boolean>;

  // Payments
  createOrder(row: PaymentOrderRow): Promise<void>;
  getOrderByProviderId(providerOrderId: string): Promise<PaymentOrderRow | null>;
  findOpenOrder(userId: string): Promise<PaymentOrderRow | null>;
  setOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  /** Returns false if a transaction with this (providerPaymentId, kind) already exists. */
  recordTransaction(row: PaymentTransactionRow): Promise<boolean>;
  listTransactions(limit?: number): Promise<(PaymentTransactionRow & { userId: string })[]>;
  /** Returns false if the webhook event id was already processed. */
  markWebhookProcessed(eventId: string, type: string): Promise<boolean>;
  getEntitlement(userId: string, product: string): Promise<EntitlementRow | null>;
  grantEntitlement(userId: string, product: string, orderId: string | null, reason: string): Promise<void>;
  revokeEntitlement(userId: string, product: string, reason: string): Promise<void>;

  // Admin / ops
  audit(row: Omit<AuditRow, "id" | "createdAt">): Promise<void>;
  listAudit(limit?: number): Promise<AuditRow[]>;
  metrics(product: string): Promise<AdminMetrics>;
  listContentVersions(): Promise<ContentVersionRow[]>;
  saveContentVersion(row: ContentVersionRow): Promise<void>;
  getPublishedContentVersion(): Promise<ContentVersionRow | null>;
  publishContentVersion(id: string): Promise<void>;
  addSupportRequest(row: SupportRequestRow): Promise<void>;
  listSupportRequests(): Promise<SupportRequestRow[]>;
  resolveSupportRequest(id: string): Promise<void>;

  // Account lifecycle
  exportAll(userId: string): Promise<Record<string, unknown>>;
  deleteUser(userId: string): Promise<void>;
}
