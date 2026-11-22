import { z } from "zod";
import { MIN_ADVANCE_HOURS, MIN_GRATUITY_PCT, MAX_GRATUITY_PCT } from "./constants";

/** Matches MAX_TOKEN_LENGTH, which is server-only. */
const MAX_QUOTE_LENGTH = 12_000;
const MIN_ADVANCE_MS = MIN_ADVANCE_HOURS * 60 * 60 * 1000;

/** A place from the browser. Only the ID counts; see PlaceInput. */
export const placeSchema = z
  .object({
    placeId: z
      .string()
      .regex(/^[A-Za-z0-9_+=/-]{10,1000}$/, "Please pick the address from the suggestions again")
      .optional(),
    text: z.string({ message: "Please enter an address" }).trim().min(3, "Please enter an address").max(300),
    typed: z.boolean().optional(),
  })
  .refine((p) => !!p.placeId || p.typed === true, {
    message: "Please pick each address from the suggestions",
  });

export const bookingTypeSchema = z.enum([
  "ONE_WAY",
  "ROUND_TRIP",
  "HOURLY",
  "AIRPORT_TRANSFER",
]);

/** The part of a quote request that costs Google lookups. */
export const tripRequestSchema = z
  .object({
    bookingType: bookingTypeSchema,
    vehicleGroup: z.enum(["STANDARD", "BUS"]).default("STANDARD"),
    pickup: placeSchema,
    dropoff: placeSchema.optional(),
    pickupAt: z.string().min(1, "Pickup date/time is required"),
    returnAt: z.string().optional(),
    hours: z.number().int().min(1).max(24).optional(),
    eventId: z.string().max(64).optional(),
  })
  .refine((d) => (d.bookingType === "HOURLY" ? !!d.hours : !!d.dropoff), {
    message: "Drop-off is required for this booking type",
    path: ["dropoff"],
  })
  .refine((d) => !Number.isNaN(new Date(d.pickupAt).getTime()), {
    message: "Please choose a valid pickup date and time",
    path: ["pickupAt"],
  })
  .refine((d) => new Date(d.pickupAt).getTime() >= Date.now() + MIN_ADVANCE_MS, {
    message: `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    path: ["pickupAt"],
  })
  .refine((d) => (d.bookingType === "ROUND_TRIP" ? !!d.returnAt : true), {
    message: "Return date/time is required for round trips",
    path: ["returnAt"],
  })
  .refine(
    (d) =>
      d.bookingType === "ROUND_TRIP" && d.returnAt
        ? new Date(d.returnAt).getTime() > new Date(d.pickupAt).getTime()
        : true,
    { message: "Return date/time must be after pickup", path: ["returnAt"] },
  );

export type TripRequest = z.infer<typeof tripRequestSchema>;

const quoteTokenSchema = z
  .string({ message: "Please refresh the page to update your price" })
  .min(1)
  .max(MAX_QUOTE_LENGTH);

const addOnsSchema = {
  meetAndGreet: z.boolean().default(false),
  luggageAssistance: z.boolean().default(false),
  travelingWithChild: z.boolean().default(false),
};

/** A new trip to look up, or a signed quote to reprice with other options. */
export const quoteRequestSchema = z
  .object({
    trip: tripRequestSchema.optional(),
    quote: quoteTokenSchema.optional(),
    passengers: z.number().int().min(1).max(60).default(1),
    luggage: z.number().int().min(0).max(30).default(0),
    ...addOnsSchema,
    gratuityPct: z.number().min(MIN_GRATUITY_PCT).max(MAX_GRATUITY_PCT).optional(),
  })
  .refine((d) => !!d.trip !== !!d.quote, {
    message: "Please refresh the page to update your price",
  });

/**
 * Full booking creation (checkout). The trip comes only from the signed
 * quote: addresses, distance, type and times sent alongside it are ignored.
 */
export const createBookingSchema = z.object({
  quote: quoteTokenSchema,
  vehicleId: z.string().min(1, "Please select a vehicle"),
  /** What the customer was shown. Only compared, never charged. */
  expectedTotal: z.number({ message: "Please refresh the page to update your price" }),

  flightNumber: z.string().max(12).optional(),
  airline: z.string().max(60).optional(),
  terminal: z.string().max(60).optional(),
  ...addOnsSchema,
  boosterSeatCount: z.number().int().min(0).max(10).default(0),
  infantSeatCount: z.number().int().min(0).max(10).default(0),

  passengers: z.number().int().min(1).max(60),
  luggage: z.number().int().min(0).max(30),
  specialRequests: z.string().max(1000).optional(),

  customerName: z.string().min(2, "Name is required").max(120),
  customerEmail: z.string().email("Valid email required"),
  customerPhone: z.string().min(7, "Valid phone required").max(30),

  // DEPOSIT still exists for older bookings, but can't be bought any more.
  paymentType: z
    .enum(["DEPOSIT", "FULL"])
    .refine((v): boolean => v === "FULL", "Full payment is required")
    .default("FULL"),

  gratuityPct: z
    .number({ message: "Please choose a tip (refresh the page if you don't see tip options)" })
    .min(MIN_GRATUITY_PCT, `Tip must be at least ${MIN_GRATUITY_PCT * 100}%`)
    .max(MAX_GRATUITY_PCT, "Tip is too high"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

/** Charter bus is a lead, not an instant checkout — final pricing and
 * availability get confirmed by a human before any payment happens. */
export const busQuoteRequestSchema = z.object({
  quote: quoteTokenSchema,
  vehicleId: z.string().min(1, "Please select a bus"),
  meetAndGreet: addOnsSchema.meetAndGreet,

  passengers: z.number().int().min(1).max(60),
  luggage: z.number().int().min(0).max(60),
  specialRequests: z.string().max(1000).optional(),

  customerName: z.string().min(2, "Name is required").max(120),
  customerEmail: z.string().email("Valid email required"),
  customerPhone: z.string().min(7, "Valid phone required").max(30),
});

export type BusQuoteRequestInput = z.infer<typeof busQuoteRequestSchema>;

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  email: z.string().email("Valid email required"),
  phone: z.string().max(30).optional(),
  company: z.string().max(120).optional(),
  subject: z.string().max(160).optional(),
  message: z.string().min(10, "Please add a short message").max(2000),
  isCorporate: z.boolean().default(false),
});

export type ContactInput = z.infer<typeof contactSchema>;

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const setPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const eventSchema = z.object({
  name: z.string().min(2).max(160),
  description: z.string().min(2).max(2000),
  venue: z.string().min(2).max(160),
  city: z.string().min(2).max(120),
  imageUrl: z.string().url().optional().or(z.literal("")),
  category: z.string().max(60).default("General"),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  surcharge: z.number().min(0).max(5000).default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  isHighlighted: z.boolean().default(false),
});

export const vehicleSchema = z.object({
  name: z.string().min(2).max(120),
  vehicleClass: z.enum([
    "SEDAN",
    "SUV",
    "VAN",
    "SPRINTER",
    "EXECUTIVE_SPRINTER",
    "MINI_BUS",
    "MID_SIZE_BUS",
    "LARGE_BUS",
    "FULL_SIZE_BUS",
  ]),
  description: z.string().min(2).max(1000),
  imageUrl: z.string().min(1),
  passengers: z.number().int().min(1).max(60),
  luggage: z.number().int().min(0).max(60),
  amenities: z.array(z.string()).default([]),
  hourlyRate: z.number().min(0),
  minHours: z.number().int().min(1).max(12),
  baseFare: z.number().min(0),
  perMile: z.number().min(0),
  perMinute: z.number().min(0),
  classMultiplier: z.number().min(0.1).max(10),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const driverSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  phone: z.string().min(7, "Valid phone required").max(30),
  email: z.string().email().optional().or(z.literal("")),
  licenseNo: z.string().max(60).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "ON_TRIP"]).default("ACTIVE"),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export const pricingRuleSchema = z.object({
  type: z.enum([
    "BASE_FARE",
    "PER_MILE",
    "PER_MINUTE",
    "HOURLY_RATE",
    "AIRPORT_FEE",
    "EVENT_SURCHARGE",
    "PEAK_HOUR_MULTIPLIER",
    "VEHICLE_MULTIPLIER",
    "MEET_AND_GREET",
    "GRATUITY_PCT",
    "TAX_PCT",
    "MINIMUM_FARE",
  ]),
  label: z.string().min(1).max(120),
  value: z.number(),
  vehicleClass: z
    .enum([
      "SEDAN",
      "SUV",
      "VAN",
      "SPRINTER",
      "EXECUTIVE_SPRINTER",
      "MINI_BUS",
      "MID_SIZE_BUS",
      "LARGE_BUS",
      "FULL_SIZE_BUS",
    ])
    .optional()
    .nullable(),
  peakStartMin: z.number().int().min(0).max(1440).optional().nullable(),
  peakEndMin: z.number().int().min(0).max(1440).optional().nullable(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
  priority: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
