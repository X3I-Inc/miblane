import { NextResponse } from "next/server";
import { z } from "zod";
import { generateFleetQuotes } from "@/lib/quote";
import { PublicError } from "@/lib/errors";
import { placeSchema } from "@/lib/validation";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { MIN_ADVANCE_HOURS, MIN_GRATUITY_PCT, MAX_GRATUITY_PCT } from "@/lib/constants";

const MIN_ADVANCE_MS = MIN_ADVANCE_HOURS * 60 * 60 * 1000;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z
  .object({
    bookingType: z.enum(["ONE_WAY", "ROUND_TRIP", "HOURLY", "AIRPORT_TRANSFER"]),
    pickup: placeSchema,
    dropoff: placeSchema.optional(),
    pickupAt: z.string().min(1),
    hours: z.number().int().min(1).max(24).optional(),
    passengers: z.number().int().min(1).max(60).default(1),
    luggage: z.number().int().min(0).max(30).default(0),
    meetAndGreet: z.boolean().optional(),
    luggageAssistance: z.boolean().optional(),
    travelingWithChild: z.boolean().optional(),
    eventId: z.string().optional(),
    vehicleGroup: z.enum(["STANDARD", "BUS"]).default("STANDARD"),
    gratuityPct: z.number().min(MIN_GRATUITY_PCT).max(MAX_GRATUITY_PCT).optional(),
  })
  .refine((d) => (d.bookingType === "HOURLY" ? !!d.hours : !!d.dropoff?.address), {
    message: "Drop-off required",
    path: ["dropoff"],
  })
  .refine((d) => !Number.isNaN(new Date(d.pickupAt).getTime()), {
    message: "Please choose a valid pickup date and time",
    path: ["pickupAt"],
  })
  .refine((d) => new Date(d.pickupAt).getTime() >= Date.now() + MIN_ADVANCE_MS, {
    message: `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    path: ["pickupAt"],
  });

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = rateLimit(`quote:${ip}`, 30, 60_000);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid input",
        issues: parsed.error.flatten(),
      },
      { status: 422 },
    );
  }

  const d = parsed.data;
  const pickupAt = new Date(d.pickupAt);
  if (Number.isNaN(pickupAt.getTime())) {
    return NextResponse.json({ error: "Invalid pickup date" }, { status: 422 });
  }

  try {
    const result = await generateFleetQuotes({
      bookingType: d.bookingType,
      pickup: d.pickup,
      dropoff: d.dropoff,
      pickupAt,
      hours: d.hours,
      passengers: d.passengers,
      luggage: d.luggage,
      meetAndGreet: d.meetAndGreet,
      luggageAssistance: d.luggageAssistance,
      travelingWithChild: d.travelingWithChild,
      eventId: d.eventId,
      vehicleGroup: d.vehicleGroup,
      gratuityPct: d.gratuityPct,
    });
    return NextResponse.json(result);
  } catch (err) {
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
