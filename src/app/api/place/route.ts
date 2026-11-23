import { NextResponse } from "next/server";
import { resolvePlace } from "@/lib/places";
import { signPlace } from "@/lib/trip-quote";
import { PublicError } from "@/lib/errors";
import { placeSchema } from "@/lib/validation";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { lookupBlocked } from "@/lib/lookup-budget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Waiting out a Google outage before falling back can take over 10 seconds.
export const maxDuration = 30;

/**
 * Names a picked place's timezone for the booking form. It also returns the
 * place signed, so the quote that follows doesn't pay to look it up again.
 */
export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  if (!rateLimit(`place:${ip}`, 15, 60_000).success) {
    return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = placeSchema.safeParse(body);
  if (!parsed.success || !parsed.data.placeId) {
    return NextResponse.json(
      { error: "Please pick the address from the suggestions" },
      { status: 422 },
    );
  }

  const blocked = await lookupBlocked(ip, "place");
  if (blocked) return blocked;

  try {
    const place = await resolvePlace(parsed.data);
    return NextResponse.json({ timeZone: place.timeZone ?? null, resolved: signPlace(place) });
  } catch (err) {
    if (err instanceof PublicError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("[place] error", err);
    return NextResponse.json({ error: "Unable to look up that place." }, { status: 500 });
  }
}
