import { NextResponse } from "next/server";
import { generateFleetQuotes } from "@/lib/quote";
import { createTripQuote, getTimeZones, readTripQuote } from "@/lib/trip-quote";
import { PublicError, StaleQuoteError } from "@/lib/errors";
import { quoteRequestSchema } from "@/lib/validation";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { lookupBlocked } from "@/lib/lookup-budget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Waiting out a Google outage before falling back can take over 10 seconds.
export const maxDuration = 30;

function tooManyRequests() {
  return NextResponse.json(
    { error: "Too many requests. Please slow down." },
    { status: 429 },
  );
}

/**
 * Takes either a trip, which is looked up once and signed, or that signed
 * quote, which is repriced for other tips and add-ons without any lookups.
 */
export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  if (!rateLimit(`quote:${ip}`, 120, 60_000).success) return tooManyRequests();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid input",
        issues: parsed.error.flatten(),
      },
      { status: 422 },
    );
  }

  const { trip: request, quote, ...options } = parsed.data;
  // Lookups cost money, so they keep the stricter limit.
  if (request) {
    if (!rateLimit(`quote-lookup:${ip}`, 10, 60_000).success) return tooManyRequests();
    const blocked = await lookupBlocked(ip, "quote");
    if (blocked) return blocked;
  }

  try {
    const { trip, token, expiresAt } = request
      ? await createTripQuote(request)
      : readTripQuote(quote!);
    const quotes = await generateFleetQuotes(trip, options);

    return NextResponse.json({
      quote: token,
      // Time left, because the customer's clock may be wrong.
      expiresInMs: expiresAt - Date.now(),
      pickup: { address: trip.pickup.address },
      dropoff: trip.dropoff && { address: trip.dropoff.address },
      pickupAt: trip.pickupAt,
      returnAt: trip.returnAt,
      timeZones: getTimeZones(trip),
      distanceMeters: trip.distanceMeters,
      durationSeconds: trip.durationSeconds,
      distanceMiles: Math.round((trip.distanceMeters / 1609.344) * 10) / 10,
      durationMinutes: Math.round(trip.durationSeconds / 60),
      routeSource: trip.routeSource,
      isAirport: trip.isAirport,
      eventSurcharge: trip.eventSurcharge,
      quotes,
    });
  } catch (err) {
    if (err instanceof StaleQuoteError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    if (err instanceof PublicError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("[quote] error", err);
    return NextResponse.json(
      { error: "Unable to generate quote. Please try again or contact us." },
      { status: 500 },
    );
  }
}
