import { z } from "zod";
import { MIN_ADVANCE_HOURS, MIN_GRATUITY_PCT, MAX_GRATUITY_PCT } from "./constants";

const MIN_ADVANCE_MS = MIN_ADVANCE_HOURS * 60 * 60 * 1000;

export const placeSchema = z.object({
  address: z.string().min(3, "Please enter an address").max(300),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export const bookingTypeSchema = z.enum([
  "ONE_WAY",
  "ROUND_TRIP",
  "HOURLY",
  "AIRPORT_TRANSFER",
]);

/** Quote request coming from the booking widget. */
export const quoteRequestSchema = z
  .object({
    bookingType: bookingTypeSchema,
    pickup: placeSchema,
    dropoff: placeSchema.optional(),
    pickupAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
    hours: z.number().int().min(1).max(24).optional(),
    vehicleId: z.string().min(1).optional(),
    passengers: z.number().int().min(1).max(60).default(1),
    luggage: z.number().int().min(0).max(30).default(0),
    isRoundTrip: z.boolean().default(false),
    returnAt: z.string().optional(),
    meetAndGreet: z.boolean().default(false),
    eventId: z.string().optional(),
  })
  .refine(
    (d) =>
      d.bookingType === "HOURLY" ? !!d.hours : !!d.dropoff?.address,
    { message: "Drop-off is required for this booking type", path: ["dropoff"] },
  )
  .refine((d) => !Number.isNaN(new Date(d.pickupAt).getTime()), {
    message: "Please choose a valid pickup date and time",
    path: ["pickupAt"],
  })
  .refine((d) => new Date(d.pickupAt).getTime() >= Date.now() + MIN_ADVANCE_MS, {
    message: `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    path: ["pickupAt"],
  })
  .refine(
    (d) =>
      d.isRoundTrip && d.returnAt
        ? new Date(d.returnAt).getTime() > new Date(d.pickupAt).getTime()
        : true,
    { message: "Return date/time must be after pickup", path: ["returnAt"] },
  );

export type QuoteRequest = z.infer<typeof quoteRequestSchema>;

/** Full booking creation (checkout). */
export const createBookingSchema = z
  .object({
    bookingType: bookingTypeSchema,
    vehicleId: z.string().min(1, "Please select a vehicle"),

    pickup: placeSchema,
    dropoff: placeSchema.optional(),
    pickupAt: z.string().min(1, "Pickup date/time is required"),
    hours: z.number().int().min(1).max(24).optional(),

    isRoundTrip: z.boolean().default(false),
    returnAt: z.string().optional(),

    flightNumber: z.string().max(12).optional(),
    airline: z.string().max(60).optional(),
    terminal: z.string().max(60).optional(),
    meetAndGreet: z.boolean().default(false),
    luggageAssistance: z.boolean().default(false),
    travelingWithChild: z.boolean().default(false),
    boosterSeatCount: z.number().int().min(0).max(10).default(0),
    infantSeatCount: z.number().int().min(0).max(10).default(0),

    passengers: z.number().int().min(1).max(60),
    luggage: z.number().int().min(0).max(30),
    specialRequests: z.string().max(1000).optional(),

    eventId: z.string().optional(),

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
  })
  .refine(
    (d) => (d.bookingType === "HOURLY" ? !!d.hours : !!d.dropoff?.address),
    { message: "Drop-off is required", path: ["dropoff"] },
  )
  // Price follows bookingType, so the return leg has to follow it too.
  .refine((d) => !d.isRoundTrip || d.bookingType === "ROUND_TRIP", {
    message: "Please choose Round Trip to book a return",
    path: ["isRoundTrip"],
  })
  .refine((d) => (d.bookingType === "ROUND_TRIP" ? !!d.returnAt : true), {
    message: "Return date/time is required for round trips",
    path: ["returnAt"],
  })
  .refine((d) => !Number.isNaN(new Date(d.pickupAt).getTime()), {
    message: "Please choose a valid pickup date and time",
    path: ["pickupAt"],
  })
  .refine((d) => new Date(d.pickupAt).getTime() >= Date.now() + MIN_ADVANCE_MS, {
    message: `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    path: ["pickupAt"],
  })
  .refine(
    (d) =>
      d.bookingType === "ROUND_TRIP" && d.returnAt
        ? new Date(d.returnAt).getTime() > new Date(d.pickupAt).getTime()
        : true,
    { message: "Return date/time must be after pickup", path: ["returnAt"] },
  );

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

/** Charter bus is a lead, not an instant checkout — final pricing and
 * availability get confirmed by a human before any payment happens. */
export const busQuoteRequestSchema = z
  .object({
    bookingType: bookingTypeSchema,
    vehicleId: z.string().min(1, "Please select a bus"),

    pickup: placeSchema,
    dropoff: placeSchema.optional(),

    pickupAt: z.string().min(1, "Pickup date/time is required"),
    hours: z.number().int().min(1).max(24).optional(),

    isRoundTrip: z.boolean().default(false),
    returnAt: z.string().optional(),

    passengers: z.number().int().min(1).max(60),
    luggage: z.number().int().min(0).max(60),
    specialRequests: z.string().max(1000).optional(),

    estimatedTotal: z.number().min(0).optional(),

    customerName: z.string().min(2, "Name is required").max(120),
    customerEmail: z.string().email("Valid email required"),
    customerPhone: z.string().min(7, "Valid phone required").max(30),
  })
  .refine(
    (d) => (d.bookingType === "HOURLY" ? !!d.hours : !!d.dropoff?.address),
    { message: "Drop-off is required", path: ["dropoff"] },
  )
  .refine((d) => (d.isRoundTrip ? !!d.returnAt : true), {
    message: "Return date/time is required for round trips",
    path: ["returnAt"],
  })
  .refine((d) => !Number.isNaN(new Date(d.pickupAt).getTime()), {
    message: "Please choose a valid pickup date and time",
    path: ["pickupAt"],
  })
  .refine((d) => new Date(d.pickupAt).getTime() >= Date.now() + MIN_ADVANCE_MS, {
    message: `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    path: ["pickupAt"],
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
