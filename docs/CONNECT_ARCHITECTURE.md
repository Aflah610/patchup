# Patchup Connect (Phase 2): architecture draft

**Status: design only. Nothing here is built, applied or tested.** The draft SQL in
`supabase/phase2-connect/0100_connect_draft.sql` is deliberately outside `supabase/migrations/`
so it is never applied by accident.

## What it is
Optional, friendship-only peer connection for people who have finished (or are well into) the journey.
Not dating. Not matching on attractiveness. Not a place to discuss or locate an ex.

## Principles
1. **Opt-in, separate profile.** A `connect_profile` is a new, minimal identity (display name, broad region, interests). It never exposes journal, mood, reflections or email.
2. **Readiness gate.** Eligible only after day 14 (or the completed programme) plus 18+ confirmation and agreement to community rules.
3. **Mutual consent.** Requests are one-way until accepted. No message before a match.
4. **Safety first.** Block is instant and silent. Report goes to a moderation queue. Rate limits on requests and messages. Link and phone-number scrubbing in early messages.
5. **No ex-monitoring.** No search by name, phone, email or handle. No location sharing beyond a coarse region chosen by the user.
6. **Moderation without casual reading.** Moderators see only reported messages (the reported message plus N messages of context), with every access written to `audit_events`.
7. **Leaving is easy.** Deleting the Connect profile removes matches, requests and messages for that user.

## Data model (draft)
- `connect_profiles(user_id PK, display_name, region, interests[], bio, status, created_at)`
- `friendship_preferences(user_id PK, age_range, regions[], interests[], open_to_groups)`
- `friendship_requests(id, from_user, to_user, note, status[pending/accepted/declined/expired], created_at)`
- `friendship_matches(id, user_a, user_b, created_at, ended_at)` (user_a < user_b)
- `conversations(id, match_id, created_at)`
- `messages(id, conversation_id, sender_id, body_ciphertext, created_at, deleted_at)`
- `blocks(blocker_id, blocked_id, created_at)` (PK both)
- `user_reports(id, reporter_id, reported_user_id, message_id, reason, details, status, created_at)`
- `moderation_actions(id, report_id, moderator_id, action[warn/suspend/ban/dismiss], notes, created_at)`

RLS: profiles readable by other eligible users only when not blocked either way. Requests readable by sender and recipient. Messages readable only by the two match members, and only while neither has blocked the other. Reports and moderation actions have no client policies (service role only).

## Messaging
- Messages are encrypted at rest with the same envelope scheme (per-conversation DEK). This is **not** end-to-end encryption; do not market it as such.
- Real-time delivery via Supabase Realtime on `messages`, filtered by RLS.
- Optional later: E2E with per-device keys (MLS or Signal protocol). Requires separate design and audit.

## Matching
Simple, explainable, no AI inference per interaction: score = shared interests + region overlap + activity recency. Daily batch of a few suggestions, not infinite swiping.

## Safety tooling needed before launch
Moderation console, keyword triage, crisis escalation in chat (988 banner on trigger words), age assurance, ToS for user-generated content, a trust and safety owner, and legal review (Section 230, state laws, India IT Rules 2021 for intermediaries).

## Effort estimate
Roughly 4 to 6 weeks of engineering plus moderation operations. Validate demand first (a waitlist toggle in Settings).
