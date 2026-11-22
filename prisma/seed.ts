import { PrismaClient, VehicleClass, PricingRuleType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding MiB Lane…");

  // ── Admin user ──────────────────────────────────────────────
  const email = (process.env.ADMIN_EMAIL || "admin@miblane.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password === "ChangeMe123!") {
    throw new Error("Set ADMIN_PASSWORD to a private value before seeding.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, isActive: true },
    create: { email, name: "MiB Lane Admin", passwordHash, role: "OWNER" },
  });
  console.log(`   ✓ Admin: ${email}`);

  // ── Vehicles ────────────────────────────────────────────────
  const vehicles = [
    {
      slug: "premium-sedan",
      name: "Mercedes-Benz E-Class, Lexus ES, Cadillac CT6",
      vehicleClass: VehicleClass.SEDAN,
      description:
        "A refined, understated luxury sedan for everyday executive travel and airport runs.",
      imageUrl: "/fleet-sedan-1.jpg",
      gallery: [
        "/fleet-sedan-1.jpg",
        "/fleet-sedan-2.jpg",
        "/fleet-sedan-3.jpg",
        "/fleet-sedan-4.jpg",
        "/premium-sedan-new-1.jpg",
      ],
      passengers: 3,
      luggage: 3,
      amenities: ["Wi-Fi", "Bottled water", "Phone chargers", "Climate control"],
      hourlyRate: 105,
      minHours: 3,
      baseFare: 65,
      perMile: 3.75,
      perMinute: 0.5,
      classMultiplier: 1.0,
      sortOrder: 0,
    },
    {
      slug: "mercedes-s-class",
      name: "Mercedes-Benz S-Class",
      vehicleClass: VehicleClass.SEDAN,
      description:
        "The pinnacle of executive sedans. Whisper-quiet cabin, reclining rear seats, and effortless refinement.",
      imageUrl: "/fleet-firstclass-1.jpg",
      gallery: [
        "/fleet-firstclass-1.jpg",
        "/fleet-firstclass-2.jpg",
        "/fleet-firstclass-3.jpg",
        "/sedan-new-1.jpg",
        "/sedan-new-3.jpg",
        "/first-class-2.jpg",
        "/sedan-new-4.jpg",
        "/sedan-new-2.jpg",
      ],
      passengers: 3,
      luggage: 3,
      amenities: ["Wi-Fi", "Bottled water", "Phone chargers", "Climate control", "Leather"],
      hourlyRate: 150,
      minHours: 3,
      baseFare: 95,
      perMile: 4.9,
      perMinute: 0.72,
      classMultiplier: 1.32,
      sortOrder: 1,
    },
    {
      slug: "cadillac-escalade",
      name: "Cadillac Escalade",
      vehicleClass: VehicleClass.SUV,
      description:
        "Commanding full-size luxury SUV with generous space for passengers and luggage alike.",
      imageUrl: "/fleet-firstclass-1.jpg",
      gallery: [
        "/fleet-firstclass-1.jpg",
        "/fleet-firstclass-2.jpg",
        "/fleet-firstclass-3.jpg",
        "/sedan-new-1.jpg",
        "/sedan-new-3.jpg",
        "/first-class-2.jpg",
        "/sedan-new-4.jpg",
        "/sedan-new-2.jpg",
      ],
      passengers: 6,
      luggage: 6,
      amenities: ["Wi-Fi", "Bottled water", "Captain seats", "Privacy glass", "USB-C"],
      hourlyRate: 145,
      minHours: 3,
      baseFare: 90,
      perMile: 4.75,
      perMinute: 0.7,
      classMultiplier: 1.35,
      sortOrder: 2,
    },
    {
      slug: "chevrolet-suburban",
      name: "Chevrolet Suburban",
      vehicleClass: VehicleClass.SUV,
      description:
        "The dependable executive SUV — spacious, discreet, and ideal for airport runs with a full party.",
      imageUrl: "/fleet-suv-1.jpg",
      gallery: [
        "/fleet-suv-1.jpg",
        "/fleet-suv-2.jpg",
        "/premium-suv-new-3.jpg",
        "/premium-suv-new-2.jpg",
        "/premium-suv-new-4.jpg",
        "/premium-suv-new-1.jpg",
      ],
      passengers: 6,
      luggage: 7,
      amenities: ["Wi-Fi", "Bottled water", "3rd-row seating", "Climate zones"],
      hourlyRate: 135,
      minHours: 3,
      baseFare: 85,
      perMile: 4.5,
      perMinute: 0.65,
      classMultiplier: 1.3,
      sortOrder: 3,
    },
    {
      slug: "mercedes-sprinter",
      name: "Mercedes-Benz Sprinter",
      vehicleClass: VehicleClass.SPRINTER,
      description:
        "Group luxury with room to spread out. Perfect for wine tours and corporate groups.",
      imageUrl: "/fleet-van.jpg",
      gallery: ["/fleet-van.jpg"],
      passengers: 11,
      luggage: 12,
      amenities: ["Wi-Fi", "Refreshment cooler", "Reclining seats", "Ambient lighting", "USB"],
      hourlyRate: 195,
      minHours: 4,
      baseFare: 140,
      perMile: 5.5,
      perMinute: 0.9,
      classMultiplier: 1.55,
      sortOrder: 4,
    },
    {
      slug: "executive-sprinter",
      name: "Executive Sprinter",
      vehicleClass: VehicleClass.EXECUTIVE_SPRINTER,
      description:
        "A mobile boardroom. Conference seating, power, and screens for productive roadshows.",
      imageUrl: "/fleet-van.jpg",
      gallery: ["/fleet-van.jpg"],
      passengers: 9,
      luggage: 9,
      amenities: ["Wi-Fi", "Conference seating", "4K display", "Power outlets", "Premium audio"],
      hourlyRate: 245,
      minHours: 4,
      baseFare: 180,
      perMile: 6.5,
      perMinute: 1.1,
      classMultiplier: 1.8,
      sortOrder: 5,
    },
    {
      slug: "luxury-suv",
      name: "GMC Yukon",
      vehicleClass: VehicleClass.SUV,
      description:
        "A refined mid-size luxury SUV for couples and small groups who value comfort and discretion.",
      imageUrl: "/fleet-suv-1.jpg",
      gallery: [
        "/fleet-suv-1.jpg",
        "/fleet-suv-2.jpg",
        "/premium-suv-new-3.jpg",
        "/premium-suv-new-2.jpg",
        "/premium-suv-new-4.jpg",
        "/premium-suv-new-1.jpg",
      ],
      passengers: 4,
      luggage: 4,
      amenities: ["Wi-Fi", "Bottled water", "Leather", "Panoramic roof"],
      hourlyRate: 130,
      minHours: 3,
      baseFare: 80,
      perMile: 4.4,
      perMinute: 0.6,
      classMultiplier: 1.25,
      sortOrder: 6,
    },
    // ── Charter bus lineup ──────────────────────────────────────
    {
      slug: "mini-bus",
      name: "Mini Bus",
      vehicleClass: VehicleClass.MINI_BUS,
      description:
        "The nimble option for small-group charters — easy loading, comfortable seating, big-bus amenities.",
      imageUrl: "/hero-minibus.jpg",
      passengers: 12,
      luggage: 12,
      amenities: ["Wi-Fi", "Reclining seats", "Overhead storage", "Climate control"],
      hourlyRate: 210,
      minHours: 4,
      baseFare: 150,
      perMile: 5.75,
      perMinute: 0.95,
      classMultiplier: 1.6,
      sortOrder: 7,
    },
    {
      slug: "mid-size-bus",
      name: "Mid-Size Bus",
      vehicleClass: VehicleClass.MID_SIZE_BUS,
      description:
        "Balances space and maneuverability — a favorite for corporate shuttles and mid-size group events.",
      imageUrl: "/van-overview.jpg",
      passengers: 28,
      luggage: 28,
      amenities: ["Wi-Fi", "Reclining seats", "Overhead storage", "PA system", "Climate control"],
      hourlyRate: 285,
      minHours: 4,
      baseFare: 195,
      perMile: 6.75,
      perMinute: 1.15,
      classMultiplier: 2.0,
      sortOrder: 8,
    },
    {
      slug: "large-bus",
      name: "Large Bus",
      vehicleClass: VehicleClass.LARGE_BUS,
      description:
        "Maximizes comfort for bigger groups — roomy aisles, ample luggage bays, smooth long-haul ride.",
      imageUrl: "/van-showcase.jpg",
      passengers: 35,
      luggage: 35,
      amenities: ["Wi-Fi", "Reclining seats", "Luggage bays", "PA system", "Restroom"],
      hourlyRate: 335,
      minHours: 4,
      baseFare: 225,
      perMile: 7.5,
      perMinute: 1.3,
      classMultiplier: 2.3,
      sortOrder: 9,
    },
    {
      slug: "full-size-bus",
      name: "Full-Size Bus",
      vehicleClass: VehicleClass.FULL_SIZE_BUS,
      description:
        "Our premium coach — built for large events, conferences, and cross-city group travel in comfort.",
      imageUrl: "/van-gallery-1.jpg",
      passengers: 56,
      luggage: 56,
      amenities: ["Wi-Fi", "Reclining seats", "Luggage bays", "PA system", "Restroom", "Entertainment screens"],
      hourlyRate: 425,
      minHours: 5,
      baseFare: 285,
      perMile: 9.0,
      perMinute: 1.6,
      classMultiplier: 2.8,
      sortOrder: 10,
    },
  ];

  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { slug: v.slug },
      update: v,
      create: v,
    });
  }
  console.log(`   ✓ ${vehicles.length} vehicles`);

  // ── Pricing rules ───────────────────────────────────────────
  await prisma.pricingRule.deleteMany();
  await prisma.pricingRule.createMany({
    data: [
      { type: PricingRuleType.AIRPORT_FEE, label: "SFO/OAK/SJC access fee", value: 22 },
      { type: PricingRuleType.MEET_AND_GREET, label: "In-terminal meet & greet", value: 35 },
      { type: PricingRuleType.GRATUITY_PCT, label: "Standard gratuity", value: 0.2 },
      { type: PricingRuleType.TAX_PCT, label: "Service tax", value: 0.0 },
      { type: PricingRuleType.MINIMUM_FARE, label: "Minimum fare", value: 95 },
      {
        type: PricingRuleType.PEAK_HOUR_MULTIPLIER,
        label: "Weekday morning peak (6–9am)",
        value: 1.15,
        peakStartMin: 6 * 60,
        peakEndMin: 9 * 60,
        daysOfWeek: [1, 2, 3, 4, 5],
      },
      {
        type: PricingRuleType.PEAK_HOUR_MULTIPLIER,
        label: "Weekday evening peak (4–7pm)",
        value: 1.15,
        peakStartMin: 16 * 60,
        peakEndMin: 19 * 60,
        daysOfWeek: [1, 2, 3, 4, 5],
      },
    ],
  });
  console.log("   ✓ Pricing rules");

  // ── Routes ──────────────────────────────────────────────────
  await prisma.route.deleteMany();
  await prisma.route.createMany({
    data: [
      { fromLabel: "SFO Airport", toLabel: "Downtown SF", fromPlace: "San Francisco International Airport (SFO)", toPlace: "Downtown San Francisco, CA", estMinutes: 25, estMiles: 14, fromPrice: 149, sortOrder: 1 },
      { fromLabel: "SFO Airport", toLabel: "Palo Alto", fromPlace: "San Francisco International Airport (SFO)", toPlace: "Palo Alto, CA", estMinutes: 30, estMiles: 20, fromPrice: 179, sortOrder: 2 },
      { fromLabel: "SJC Airport", toLabel: "Cupertino", fromPlace: "San Jose International Airport (SJC)", toPlace: "Cupertino, CA", estMinutes: 18, estMiles: 10, fromPrice: 129, sortOrder: 3 },
      { fromLabel: "Downtown SF", toLabel: "Napa Valley", fromPlace: "Downtown San Francisco, CA", toPlace: "Napa, CA", estMinutes: 75, estMiles: 50, fromPrice: 395, sortOrder: 4 },
      { fromLabel: "Palo Alto", toLabel: "SFO Airport", fromPlace: "Palo Alto, CA", toPlace: "San Francisco International Airport (SFO)", estMinutes: 32, estMiles: 20, fromPrice: 179, sortOrder: 5 },
      { fromLabel: "OAK Airport", toLabel: "Berkeley", fromPlace: "Oakland International Airport (OAK)", toPlace: "Berkeley, CA", estMinutes: 22, estMiles: 12, fromPrice: 139, sortOrder: 6 },
      { fromLabel: "San Francisco", toLabel: "Sonoma", fromPlace: "San Francisco, CA", toPlace: "Sonoma, CA", estMinutes: 70, estMiles: 45, fromPrice: 375, sortOrder: 7 },
      { fromLabel: "Menlo Park", toLabel: "SFO Airport", fromPlace: "Menlo Park, CA", toPlace: "San Francisco International Airport (SFO)", estMinutes: 30, estMiles: 22, fromPrice: 185, sortOrder: 8 },
    ],
  });
  console.log("   ✓ Popular routes");

  // ── Events ──────────────────────────────────────────────────
  await prisma.event.deleteMany();
  const now = new Date();
  const future = (days: number) => new Date(now.getTime() + days * 86400000);
  await prisma.event.createMany({
    data: [
      { slug: "dreamforce", name: "Dreamforce", description: "Salesforce's flagship conference at Moscone Center — executive transport and roadshow support.", venue: "Moscone Center", city: "San Francisco", category: "Conference", startDate: future(40), endDate: future(43), surcharge: 45, isHighlighted: true, imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80" },
      { slug: "techcrunch-disrupt", name: "TechCrunch Disrupt", description: "The premier startup conference. Reliable transfers for founders, investors, and press.", venue: "Moscone West", city: "San Francisco", category: "Conference", startDate: future(60), endDate: future(62), surcharge: 40, imageUrl: "https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=1200&q=80" },
      { slug: "outside-lands", name: "Outside Lands", description: "Golden Gate Park's iconic music festival — group transport and late-night returns.", venue: "Golden Gate Park", city: "San Francisco", category: "Concert", startDate: future(75), endDate: future(77), surcharge: 55, isHighlighted: true, imageUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=80" },
      { slug: "rsa-conference", name: "RSA Conference", description: "The world's leading cybersecurity conference at Moscone Center.", venue: "Moscone Center", city: "San Francisco", category: "Conference", startDate: future(90), endDate: future(94), surcharge: 40 },
      { slug: "warriors-game", name: "Golden State Warriors", description: "Chase Center game-night transportation with door-to-door service.", venue: "Chase Center", city: "San Francisco", category: "Sports", startDate: future(12), endDate: future(12), surcharge: 35, imageUrl: "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80" },
      { slug: "49ers-game", name: "San Francisco 49ers", description: "Levi's Stadium game day — beat the traffic in a private chauffeured vehicle.", venue: "Levi's Stadium", city: "Santa Clara", category: "Sports", startDate: future(20), endDate: future(20), surcharge: 45 },
      { slug: "giants-game", name: "San Francisco Giants", description: "Oracle Park baseball transportation and waterfront drop-off.", venue: "Oracle Park", city: "San Francisco", category: "Sports", startDate: future(8), endDate: future(8), surcharge: 30 },
      { slug: "bottlerock-napa", name: "BottleRock Napa Valley", description: "Napa's music, wine & food festival — luxury group transport from the Bay.", venue: "Napa Valley Expo", city: "Napa", category: "Festival", startDate: future(110), endDate: future(112), surcharge: 65, isHighlighted: true, imageUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=80" },
    ],
  });
  console.log("   ✓ Bay Area events");

  // ── Testimonials ────────────────────────────────────────────
  await prisma.testimonial.deleteMany();
  await prisma.testimonial.createMany({
    data: [
      { author: "Katherine M.", role: "VP of Operations", company: "Fintech, SF", quote: "Flawless every time. My chauffeur tracks my flights and is always waiting curbside. MiB Lane is the only service I trust for client pickups.", rating: 5, sortOrder: 1 },
      { author: "David R.", role: "Managing Partner", company: "Sand Hill Road VC", quote: "We run our entire roadshow schedule through MiB Lane. Professional, discreet, and never once late. The Executive Sprinter is a mobile boardroom.", rating: 5, sortOrder: 2 },
      { author: "Priya S.", role: "Executive Assistant", quote: "Booking is effortless and the pricing is fixed — no surprises for expense reports. Our leadership team won't ride with anyone else.", rating: 5, sortOrder: 3 },
      { author: "Michael T.", role: "Wine Club Member", quote: "Our Napa day was perfect. The driver knew every winery and handled all logistics. We just enjoyed the ride.", rating: 5, sortOrder: 4 },
      { author: "Elena V.", role: "Event Planner", quote: "Coordinated 40 guests across three Sprinters for a gala. Immaculate vehicles, on-time, and the dispatch team was superb.", rating: 5, sortOrder: 5 },
      { author: "James H.", role: "Frequent Flyer", quote: "SFO to Palo Alto in an S-Class after a red-eye is the only way to travel. Water, Wi-Fi, and a quiet, smooth ride.", rating: 5, sortOrder: 6 },
    ],
  });
  console.log("   ✓ Testimonials");

  // ── FAQs ────────────────────────────────────────────────────
  await prisma.faq.deleteMany();
  await prisma.faq.createMany({
    data: [
      { question: "What areas do you serve?", answer: "MiB Lane serves the entire San Francisco Bay Area, including SFO, OAK & SJC airports and cities from San Francisco to San Jose, the Peninsula, East Bay, and Napa & Sonoma wine country.", sortOrder: 1 },
      { question: "How does pricing work?", answer: "All quotes are fixed and all-inclusive. The price you see at booking is the price you pay — no surge pricing and no hidden fees. Gratuity is shown transparently and is adjustable.", sortOrder: 2 },
      { question: "Do you track flights?", answer: "Yes. For airport pickups we monitor your flight in real time and adjust for delays at no extra charge. Add meet & greet for in-terminal greeting with a name sign.", sortOrder: 3 },
      { question: "What is your cancellation policy?", answer: "Complimentary cancellation up to 24 hours before your scheduled pickup for a full refund. Within 24 hours, the deposit may be retained. Airport and hourly bookings may vary.", sortOrder: 4 },
      { question: "Can I book an hourly chauffeur?", answer: "Absolutely. Hourly service gives you a dedicated chauffeur and vehicle with unlimited stops. Minimums range from 3–4 hours depending on the vehicle.", sortOrder: 5 },
      { question: "Do you offer corporate accounts?", answer: "Yes. We offer managed corporate accounts with consolidated billing, priority dispatch, and dedicated account management. Contact us to set one up.", sortOrder: 6 },
      { question: "Are your chauffeurs licensed and insured?", answer: "Every chauffeur is TCP-licensed, commercially insured, background-checked, and trained in executive protocol and hospitality.", sortOrder: 7 },
      { question: "When is my booking confirmed?", answer: "Your reservation is confirmed the moment your payment succeeds. You'll instantly receive a confirmation, receipt, and invoice by email.", sortOrder: 8 },
    ],
  });
  console.log("   ✓ FAQs");

  console.log("✅ Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
