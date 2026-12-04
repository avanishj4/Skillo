import { NextResponse } from "next/server";
import type { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * Returns a consistent JSON error response without leaking internal errors or stack traces.
 */
export function apiError(
  message: string,
  status: number,
  headers?: HeadersInit
): NextResponse {
  return NextResponse.json({ error: message }, { status, headers });
}

/**
 * Applies per-IP rate limiting for an API route and returns a 429 response when exceeded.
 */
export function enforceRateLimit(
  req: Request,
  keyPrefix: string,
  maxRequests = 20,
  windowMs = 60_000
): NextResponse | null {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`${keyPrefix}:${ip}`, maxRequests, windowMs);
  if (rate.allowed) return null;
  return apiError("Too many requests. Please wait a moment and try again.", 429, {
    "Retry-After": String(rate.retryAfterSeconds),
  });
}

/**
 * Parses a JSON request body and validates it with a Zod schema, returning a typed payload
 * or a uniform 400 JSON error response.
 */
export async function parseJsonBody<T>(
  req: Request,
  schema: z.ZodType<T>,
  invalidMessage: string | ((err: z.ZodError) => string)
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return { ok: false, response: apiError("Invalid JSON body", 400) };
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    const msg =
      typeof invalidMessage === "function"
        ? invalidMessage(parsed.error)
        : invalidMessage;
    return { ok: false, response: apiError(msg, 400) };
  }
  return { ok: true, data: parsed.data };
}
