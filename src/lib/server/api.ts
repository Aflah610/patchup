import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { assertProductionSafe } from "@/lib/env";
import { clientIp, rateLimit } from "./ratelimit";
import { getSessionUser, type SessionUser } from "./session";

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra?: Record<string, unknown>) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, cacheControl = "no-store") =>
  NextResponse.json(data, { status, headers: { "Cache-Control": cacheControl } });

/** Static course content: safe to keep in the user's own browser cache briefly, never in shared caches. */
export const PRIVATE_CONTENT_CACHE = "private, max-age=300";

export async function requireUser(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u) throw new HttpError(401, "Please sign in to continue.");
  return u;
}

export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser();
  if (u.role !== "admin" || u.isAnonymous) throw new HttpError(403, "Not allowed.");
  return u;
}

export async function parseBody<T>(req: Request, schema: ZodType<T>, maxBytes = 64_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "That's too large to save.");
  let raw: unknown;
  try {
    raw = text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(400, "Invalid request.");
  return parsed.data;
}

export function limit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  const r = rateLimit(`${bucket}:${clientIp(req)}`, max, windowMs);
  if (!r.ok) throw new HttpError(429, "Too many requests. Please wait a moment.", { retryAfter: r.retryAfter });
}

/**
 * Wraps a route handler: production-safety check, consistent error shape,
 * and no leaking of internal errors or user content into logs.
 */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      assertProductionSafe();
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      // Log the error class and message only; never request bodies.
      console.error("[api]", e instanceof Error ? `${e.name}: ${e.message}` : "unknown error");
      return json({ error: "Something went wrong on our side. Please try again." }, 500);
    }
  };
}
