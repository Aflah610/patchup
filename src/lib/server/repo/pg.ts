import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import type {
  AdminMetrics, AuditRow, BoundaryEventRow, ContentVersionRow, DayProgressRow, EntitlementRow, GameSessionRow,
  GameStateRow, GoalRow, JournalRow, LetterRow, MoodRow, NotificationPrefsRow, OrderStatus, PaymentOrderRow,
  PaymentTransactionRow, PreferencesRow, Profile, Repo, Role, SupportRequestRow,
} from "./types";

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : String(v));
const isoReq = (v: unknown) => iso(v) as string;

/**
 * Postgres repository (Supabase). Uses a privileged connection and scopes
 * every user query by the server-authenticated user id.
 */
export class PgRepo implements Repo {
  constructor(private pool: Pool) {}

  static fromUrl(url: string, ca?: string) {
    const local = url.includes("localhost") || url.includes("127.0.0.1");
    // With DATABASE_CA_CERT set the server certificate is verified; without it the connection is encrypted but unverified.
    const ssl = local ? false : ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false };
    return new PgRepo(new Pool({ connectionString: url, max: 5, ssl }));
  }

  private q<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
    return this.pool.query(sql, params).then((r) => r.rows as T[]);
  }

  private async tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query("begin");
      const out = await fn(c);
      await c.query("commit");
      return out;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  }

  private profile(r: Record<string, unknown>): Profile {
    return { id: String(r.id), email: (r.email as string) ?? null, role: r.role as Role, createdAt: isoReq(r.created_at) };
  }

  async upsertProfile(p: { id: string; email: string | null }) {
    const [r] = await this.q(
      `insert into profiles (id, email) values ($1, $2)
       on conflict (id) do update set email = coalesce(excluded.email, profiles.email)
       returning *`,
      [p.id, p.email],
    );
    return this.profile(r);
  }
  async getProfile(userId: string) {
    const [r] = await this.q(`select * from profiles where id = $1`, [userId]);
    return r ? this.profile(r) : null;
  }
  async findProfileByEmail(email: string) {
    const [r] = await this.q(`select * from profiles where lower(email) = lower($1) limit 1`, [email]);
    return r ? this.profile(r) : null;
  }
  async setRole(userId: string, role: Role) {
    await this.q(`update profiles set role = $2 where id = $1`, [userId, role]);
  }
  async getWrappedKey(userId: string) {
    const [r] = await this.q<{ wrapped_key: string }>(`select wrapped_key from user_keys where user_id = $1`, [userId]);
    return r?.wrapped_key ?? null;
  }
  async putWrappedKeyIfAbsent(userId: string, wrapped: string) {
    await this.q(`insert into user_keys (user_id, wrapped_key) values ($1, $2) on conflict (user_id) do nothing`, [userId, wrapped]);
    return (await this.getWrappedKey(userId))!;
  }

  async getPreferences(userId: string): Promise<PreferencesRow | null> {
    const [r] = await this.q(`select data, updated_at from preferences where user_id = $1`, [userId]);
    return r ? { data: r.data as Record<string, unknown>, updatedAt: isoReq(r.updated_at) } : null;
  }
  async mergePreferences(userId: string, patch: Record<string, unknown>) {
    await this.q(
      `insert into preferences (user_id, data) values ($1, $2::jsonb)
       on conflict (user_id) do update set data = preferences.data || excluded.data, updated_at = now()`,
      [userId, JSON.stringify(patch)],
    );
  }
  async getNotificationPrefs(userId: string): Promise<NotificationPrefsRow | null> {
    const [r] = await this.q(`select * from notification_preferences where user_id = $1`, [userId]);
    return r
      ? { enabled: !!r.enabled, reminderTime: (r.reminder_time as string) ?? null, timezone: (r.timezone as string) ?? null, quietHours: !!r.quiet_hours, updatedAt: isoReq(r.updated_at) }
      : null;
  }
  async setNotificationPrefs(userId: string, p: Omit<NotificationPrefsRow, "updatedAt">) {
    await this.q(
      `insert into notification_preferences (user_id, enabled, reminder_time, timezone, quiet_hours) values ($1,$2,$3,$4,$5)
       on conflict (user_id) do update set enabled=$2, reminder_time=$3, timezone=$4, quiet_hours=$5, updated_at=now()`,
      [userId, p.enabled, p.reminderTime, p.timezone, p.quietHours],
    );
  }

  async upsertDayProgress(userId: string, row: DayProgressRow) {
    await this.q(
      `insert into day_progress (user_id, day, status, step, one_minute, content_version, started_at, completed_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (user_id, day) do update set
         status = case when day_progress.status = 'completed' then 'completed' else excluded.status end,
         step = case when day_progress.status = 'completed' then day_progress.step else excluded.step end,
         one_minute = case when day_progress.status = 'completed' then day_progress.one_minute else excluded.one_minute end,
         completed_at = coalesce(day_progress.completed_at, excluded.completed_at),
         content_version = excluded.content_version,
         updated_at = excluded.updated_at`,
      [userId, row.day, row.status, row.step, row.oneMinute, row.contentVersion, row.startedAt, row.completedAt, row.updatedAt],
    );
  }
  async listDayProgress(userId: string): Promise<DayProgressRow[]> {
    const rows = await this.q(`select * from day_progress where user_id = $1 order by day`, [userId]);
    return rows.map((r) => ({
      day: Number(r.day), status: r.status as DayProgressRow["status"], step: Number(r.step), oneMinute: !!r.one_minute,
      contentVersion: String(r.content_version), startedAt: isoReq(r.started_at), completedAt: iso(r.completed_at), updatedAt: isoReq(r.updated_at),
    }));
  }

  async addMood(userId: string, row: MoodRow) {
    await this.q(
      `insert into mood_checkins (id, user_id, mood, feelings, context, day, created_at) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing`,
      [row.id, userId, row.mood, row.feelings, row.context, row.day, row.createdAt],
    );
  }
  async listMoods(userId: string): Promise<MoodRow[]> {
    const rows = await this.q(`select * from mood_checkins where user_id = $1 order by created_at`, [userId]);
    return rows.map((r) => ({ id: String(r.id), mood: Number(r.mood), feelings: r.feelings as string[], context: r.context as MoodRow["context"], day: r.day == null ? null : Number(r.day), createdAt: isoReq(r.created_at) }));
  }
  async addBoundaryEvent(userId: string, row: BoundaryEventRow) {
    await this.q(
      `insert into boundary_events (id, user_id, type, strategy, note_enc, created_at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing`,
      [row.id, userId, row.type, row.strategy, row.noteEnc, row.createdAt],
    );
  }
  async deleteBoundaryEvent(userId: string, id: string) {
    await this.q(`delete from boundary_events where user_id = $1 and id = $2`, [userId, id]);
  }
  async listBoundaryEvents(userId: string): Promise<BoundaryEventRow[]> {
    const rows = await this.q(`select * from boundary_events where user_id = $1 order by created_at`, [userId]);
    return rows.map((r) => ({ id: String(r.id), type: r.type as BoundaryEventRow["type"], strategy: (r.strategy as string) ?? null, noteEnc: (r.note_enc as string) ?? null, createdAt: isoReq(r.created_at) }));
  }
  async upsertGoal(userId: string, row: GoalRow) {
    await this.q(
      `insert into personal_goals (id, user_id, text_enc, status, created_at, updated_at) values ($1,$2,$3,$4,$5,$6)
       on conflict (id) do update set text_enc = excluded.text_enc, status = excluded.status, updated_at = excluded.updated_at
       where personal_goals.user_id = $2`,
      [row.id, userId, row.textEnc, row.status, row.createdAt, row.updatedAt],
    );
  }
  async deleteGoal(userId: string, id: string) {
    await this.q(`delete from personal_goals where user_id = $1 and id = $2`, [userId, id]);
  }
  async listGoals(userId: string): Promise<GoalRow[]> {
    const rows = await this.q(`select * from personal_goals where user_id = $1 order by created_at`, [userId]);
    return rows.map((r) => ({ id: String(r.id), textEnc: String(r.text_enc), status: r.status as GoalRow["status"], createdAt: isoReq(r.created_at), updatedAt: isoReq(r.updated_at) }));
  }

  async saveGameState(userId: string, row: GameStateRow) {
    await this.q(
      `insert into mini_game_states (user_id, game, state_enc, updated_at) values ($1,$2,$3,$4)
       on conflict (user_id, game) do update set state_enc = excluded.state_enc, updated_at = excluded.updated_at`,
      [userId, row.game, row.stateEnc, row.updatedAt],
    );
  }
  async listGameStates(userId: string): Promise<GameStateRow[]> {
    const rows = await this.q(`select * from mini_game_states where user_id = $1`, [userId]);
    return rows.map((r) => ({ game: String(r.game), stateEnc: String(r.state_enc), updatedAt: isoReq(r.updated_at) }));
  }
  async addGameSession(userId: string, row: GameSessionRow) {
    await this.q(
      `insert into mini_game_sessions (id, user_id, game, day, completed_at) values ($1,$2,$3,$4,$5) on conflict (id) do nothing`,
      [row.id, userId, row.game, row.day, row.completedAt],
    );
  }
  async listGameSessions(userId: string): Promise<GameSessionRow[]> {
    const rows = await this.q(`select * from mini_game_sessions where user_id = $1 order by completed_at`, [userId]);
    return rows.map((r) => ({ id: String(r.id), game: String(r.game), day: r.day == null ? null : Number(r.day), completedAt: isoReq(r.completed_at) }));
  }

  async upsertJournal(userId: string, row: JournalRow) {
    await this.q(
      `insert into encrypted_journal_entries (id, user_id, kind, day, mood, body_enc, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (id) do update set body_enc = excluded.body_enc, mood = excluded.mood, updated_at = excluded.updated_at
       where encrypted_journal_entries.user_id = $2`,
      [row.id, userId, row.kind, row.day, row.mood, row.bodyEnc, row.createdAt, row.updatedAt],
    );
  }
  async listJournal(userId: string): Promise<JournalRow[]> {
    const rows = await this.q(`select * from encrypted_journal_entries where user_id = $1 order by created_at desc`, [userId]);
    return rows.map((r) => ({ id: String(r.id), kind: r.kind as JournalRow["kind"], day: r.day == null ? null : Number(r.day), mood: r.mood == null ? null : Number(r.mood), bodyEnc: String(r.body_enc), createdAt: isoReq(r.created_at), updatedAt: isoReq(r.updated_at) }));
  }
  async deleteJournal(userId: string, id: string) {
    const rows = await this.q(`delete from encrypted_journal_entries where user_id = $1 and id = $2 returning id`, [userId, id]);
    return rows.length > 0;
  }
  async addLetter(userId: string, row: LetterRow) {
    await this.q(
      `insert into unsent_letters (id, user_id, kind, recipient_enc, body_enc, sealed_at, opens_at, archived, created_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing`,
      [row.id, userId, row.kind, row.recipientEnc, row.bodyEnc, row.sealedAt, row.opensAt, row.archived, row.createdAt],
    );
  }
  async listLetters(userId: string): Promise<LetterRow[]> {
    const rows = await this.q(`select * from unsent_letters where user_id = $1 order by created_at desc`, [userId]);
    return rows.map((r) => ({ id: String(r.id), kind: r.kind as LetterRow["kind"], recipientEnc: String(r.recipient_enc), bodyEnc: String(r.body_enc), sealedAt: isoReq(r.sealed_at), opensAt: iso(r.opens_at), archived: !!r.archived, createdAt: isoReq(r.created_at) }));
  }
  async updateLetter(userId: string, id: string, patch: Partial<Pick<LetterRow, "archived">>) {
    const rows = await this.q(`update unsent_letters set archived = coalesce($3, archived) where user_id = $1 and id = $2 returning id`, [userId, id, patch.archived ?? null]);
    return rows.length > 0;
  }
  async deleteLetter(userId: string, id: string) {
    const rows = await this.q(`delete from unsent_letters where user_id = $1 and id = $2 returning id`, [userId, id]);
    return rows.length > 0;
  }

  private order(r: Record<string, unknown>): PaymentOrderRow {
    return {
      id: String(r.id), userId: String(r.user_id), provider: r.provider as PaymentOrderRow["provider"], providerOrderId: String(r.provider_order_id),
      amountCents: Number(r.amount_cents), currency: String(r.currency), status: r.status as OrderStatus, createdAt: isoReq(r.created_at), updatedAt: isoReq(r.updated_at),
    };
  }
  async createOrder(row: PaymentOrderRow) {
    await this.q(
      `insert into payment_orders (id, user_id, provider, provider_order_id, amount_cents, currency, status, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [row.id, row.userId, row.provider, row.providerOrderId, row.amountCents, row.currency, row.status, row.createdAt, row.updatedAt],
    );
  }
  async getOrderByProviderId(providerOrderId: string) {
    const [r] = await this.q(`select * from payment_orders where provider_order_id = $1`, [providerOrderId]);
    return r ? this.order(r) : null;
  }
  async findOpenOrder(userId: string) {
    const [r] = await this.q(
      `select * from payment_orders where user_id = $1 and status in ('created','attempted') and created_at > now() - interval '30 minutes' order by created_at desc limit 1`,
      [userId],
    );
    return r ? this.order(r) : null;
  }
  async setOrderStatus(orderId: string, status: OrderStatus) {
    // A paid order is terminal.
    await this.q(`update payment_orders set status = case when status = 'paid' then status else $2 end, updated_at = now() where id = $1`, [orderId, status]);
  }
  async recordTransaction(row: PaymentTransactionRow) {
    const rows = await this.q(
      `insert into payment_transactions (id, order_id, provider_payment_id, kind, status, amount_cents, created_at) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (provider_payment_id, kind) do nothing returning id`,
      [row.id, row.orderId, row.providerPaymentId, row.kind, row.status, row.amountCents, row.createdAt],
    );
    return rows.length > 0;
  }
  async listTransactions(limit = 200) {
    const rows = await this.q(
      `select t.*, o.user_id from payment_transactions t join payment_orders o on o.id = t.order_id order by t.created_at desc limit $1`,
      [limit],
    );
    return rows.map((r) => ({
      id: String(r.id), orderId: String(r.order_id), providerPaymentId: String(r.provider_payment_id), kind: r.kind as PaymentTransactionRow["kind"],
      status: String(r.status), amountCents: Number(r.amount_cents), createdAt: isoReq(r.created_at), userId: String(r.user_id ?? ""),
    }));
  }
  async markWebhookProcessed(eventId: string, type: string) {
    const rows = await this.q(`insert into webhook_events (event_id, type) values ($1, $2) on conflict do nothing returning event_id`, [eventId, type]);
    return rows.length > 0;
  }
  async getEntitlement(userId: string, product: string): Promise<EntitlementRow | null> {
    const [r] = await this.q(`select * from entitlements where user_id = $1 and product = $2`, [userId, product]);
    return r
      ? { userId: String(r.user_id), product: String(r.product), status: r.status as EntitlementRow["status"], sourceOrderId: (r.source_order_id as string) ?? null, grantedAt: isoReq(r.granted_at), revokedAt: iso(r.revoked_at), reason: (r.reason as string) ?? null }
      : null;
  }
  async grantEntitlement(userId: string, product: string, orderId: string | null, reason: string) {
    await this.q(
      `insert into entitlements (user_id, product, status, source_order_id, reason) values ($1,$2,'active',$3,$4)
       on conflict (user_id, product) do update set status='active', source_order_id = coalesce(excluded.source_order_id, entitlements.source_order_id),
         granted_at = case when entitlements.status = 'active' then entitlements.granted_at else now() end, revoked_at = null, reason = excluded.reason
       where entitlements.status <> 'active'`,
      [userId, product, orderId, reason],
    );
  }
  async revokeEntitlement(userId: string, product: string, reason: string) {
    await this.q(`update entitlements set status='revoked', revoked_at=now(), reason=$3 where user_id=$1 and product=$2 and status='active'`, [userId, product, reason]);
  }

  async audit(row: Omit<AuditRow, "id" | "createdAt">) {
    await this.q(`insert into audit_events (id, actor_id, action, target_user_id, meta) values ($1,$2,$3,$4,$5)`, [randomUUID(), row.actorId, row.action, row.targetUserId, JSON.stringify(row.meta)]);
  }
  async listAudit(limit = 100): Promise<AuditRow[]> {
    const rows = await this.q(`select * from audit_events order by created_at desc limit $1`, [limit]);
    return rows.map((r) => ({ id: String(r.id), actorId: (r.actor_id as string) ?? null, action: String(r.action), targetUserId: (r.target_user_id as string) ?? null, meta: r.meta as Record<string, unknown>, createdAt: isoReq(r.created_at) }));
  }

  async metrics(product: string): Promise<AdminMetrics> {
    const [[u], [p], [money], dc, [reach], gs, [sup]] = await Promise.all([
      this.q<{ n: string }>(`select count(*) n from profiles`),
      this.q<{ n: string }>(`select count(*) n from entitlements where product=$1 and status='active'`, [product]),
      this.q<{ rev: string | null; ref: string | null }>(
        `select sum(amount_cents) filter (where kind='payment' and status='captured') rev, sum(amount_cents) filter (where kind='refund') ref from payment_transactions`,
      ),
      this.q<{ day: number; n: string }>(`select day, count(*) n from day_progress where status='completed' group by day`),
      this.q<Record<string, string>>(
        `select count(*) filter (where m>=3) d3, count(*) filter (where m>=7) d7, count(*) filter (where m>=14) d14, count(*) filter (where m>=30) d30
         from (select user_id, max(day) m from day_progress where status='completed' group by user_id) x`,
      ),
      this.q<{ game: string; n: string }>(`select game, count(*) n from mini_game_sessions group by game`),
      this.q<{ n: string }>(`select count(*) n from support_requests where status='open'`),
    ]);
    const totalUsers = Number(u.n);
    const paidUsers = Number(p.n);
    const refundedCents = Number(money.ref ?? 0);
    return {
      totalUsers, paidUsers, freeUsers: totalUsers - paidUsers, revenueCents: Number(money.rev ?? 0) - refundedCents, refundedCents,
      conversionRate: totalUsers ? paidUsers / totalUsers : 0,
      dayCompletions: Object.fromEntries(dc.map((r) => [Number(r.day), Number(r.n)])),
      usersReachedDay: { day3: Number(reach.d3), day7: Number(reach.d7), day14: Number(reach.d14), day30: Number(reach.d30) },
      gameSessions: Object.fromEntries(gs.map((r) => [r.game, Number(r.n)])),
      openSupport: Number(sup.n),
    };
  }

  private cv(r: Record<string, unknown>): ContentVersionRow {
    return { id: String(r.id), version: String(r.version), status: r.status as ContentVersionRow["status"], notes: String(r.notes), overrides: r.overrides as Record<string, unknown>, createdBy: (r.created_by as string) ?? null, createdAt: isoReq(r.created_at), publishedAt: iso(r.published_at) };
  }
  async listContentVersions() {
    return (await this.q(`select * from content_versions order by created_at desc`)).map((r) => this.cv(r));
  }
  async saveContentVersion(row: ContentVersionRow) {
    await this.q(
      `insert into content_versions (id, version, status, notes, overrides, created_by, created_at) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (id) do update set notes = excluded.notes, overrides = excluded.overrides where content_versions.status = 'draft'`,
      [row.id, row.version, row.status, row.notes, JSON.stringify(row.overrides), row.createdBy, row.createdAt],
    );
  }
  async getPublishedContentVersion() {
    const [r] = await this.q(`select * from content_versions where status='published'`);
    return r ? this.cv(r) : null;
  }
  async publishContentVersion(id: string) {
    await this.tx(async (c) => {
      await c.query(`update content_versions set status='archived' where status='published'`);
      await c.query(`update content_versions set status='published', published_at=now() where id=$1`, [id]);
    });
  }
  async addSupportRequest(row: SupportRequestRow) {
    await this.q(`insert into support_requests (id, user_id, kind, status, message, created_at) values ($1,$2,$3,$4,$5,$6)`, [row.id, row.userId, row.kind, row.status, row.message, row.createdAt]);
  }
  async listSupportRequests(): Promise<SupportRequestRow[]> {
    const rows = await this.q(`select * from support_requests order by created_at desc limit 200`);
    return rows.map((r) => ({ id: String(r.id), userId: (r.user_id as string) ?? null, kind: r.kind as SupportRequestRow["kind"], status: r.status as SupportRequestRow["status"], message: String(r.message), createdAt: isoReq(r.created_at), resolvedAt: iso(r.resolved_at) }));
  }
  async resolveSupportRequest(id: string) {
    await this.q(`update support_requests set status='resolved', resolved_at=now() where id=$1`, [id]);
  }

  async exportAll(userId: string) {
    return {
      profile: await this.getProfile(userId),
      preferences: await this.getPreferences(userId),
      notificationPreferences: await this.getNotificationPrefs(userId),
      dayProgress: await this.listDayProgress(userId),
      moods: await this.listMoods(userId),
      boundaryEvents: await this.listBoundaryEvents(userId),
      goals: await this.listGoals(userId),
      gameStates: await this.listGameStates(userId),
      gameSessions: await this.listGameSessions(userId),
      journal: await this.listJournal(userId),
      letters: await this.listLetters(userId),
      entitlements: await this.q(`select product, status, granted_at, revoked_at from entitlements where user_id=$1`, [userId]),
      orders: await this.q(`select id, amount_cents, currency, status, created_at from payment_orders where user_id=$1`, [userId]),
    };
  }

  async deleteUser(userId: string) {
    // Cascades remove all personal rows (and the wrapped key => crypto-shred).
    // payment_orders.user_id is set null to retain accounting records.
    await this.q(`delete from profiles where id = $1`, [userId]);
  }
}
