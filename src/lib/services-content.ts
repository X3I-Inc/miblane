/**
 * Rich content for the dedicated service pages (/services/[slug]).
 * Structure is inspired by premium chauffeur service pages; all copy is
 * original and paraphrased for MiB Lane.
 */

export interface ServiceBenefit {
  icon: string; // key mapped to a lucide icon in the page
  title: string;
  desc: string;
}
export interface ServiceStep {
  title: string;
  desc: string;
}
export interface ServiceFaq {
  q: string;
  a: string;
}
export interface ServiceContent {
  slug: string;
  title: string;
  eyebrow: string;
  metaTitle: string;
  metaDescription: string;
  heroHeadline: string;
  heroIntro: string;
  overview: string[];
  benefits: ServiceBenefit[];
  features: string[];
  steps: ServiceStep[];
  idealFor: string[];
  faqs: ServiceFaq[];
  cta: "Book Now" | "Get a Quote";
  heroImageAlt: string;
  overviewImageAlt: string;
  /** Optional full-bleed hero background image (public path). */
  heroImage?: string;
  /** Optional full-bleed hero background video (public path, mp4). */
  heroVideo?: string;
  /** Optional real photo for the overview section (public path). */
  overviewImage?: string;
  /** Optional CSS object-position for the overview photo (e.g. "center 70%"). */
  overviewImagePosition?: string;
  /** Optional real photo for the standard hero's right-column frame (public path). */
  heroSideImage?: string;
  /** Optional full-width photo showcase band with an overlaid caption. */
  showcase?: {
    image: string;
    alt: string;
    eyebrow: string;
    title: string;
    text: string;
  };
  /** Optional photo gallery grid. */
  gallery?: {
    title: string;
    images: { src: string; alt: string }[];
  };
  /** Optional fixed-rate reference table. */
  rateTable?: RateTable;
}

export interface RateTable {
  title: string;
  intro: string;
  /** Column headers after the leading "Route" column. */
  columns: string[];
  rows: RateRow[];
  note?: string;
}

export interface RateRow {
  route: string;
  /** One cell per column, aligned to `columns`. */
  cells: string[];
}

export const SERVICES: ServiceContent[] = [
  {
    slug: "airport-transfers",
    title: "Airport Transfers",
    eyebrow: "SFO · OAK · SJC",
    metaTitle: "Airport Transfers — SFO, OAK & SJC Car Service",
    metaDescription:
      "Chauffeured Bay Area airport transfers with real-time flight tracking, meet & greet, and fixed pricing. Serving SFO, OAK, and SJC around the clock.",
    heroHeadline: "Airport transfers, perfectly timed.",
    heroIntro:
      "Chauffeured, door-to-door rides to and from every Bay Area airport — with your flight tracked and your driver waiting the moment you land.",
    overview: [
      "Travel to and from SFO, OAK, and SJC without a second thought. We monitor your flight in real time and automatically adjust pickup for early or delayed arrivals, so there is never a rush — and never a wait charge for normal delays.",
      "For arrivals, add in-terminal meet & greet and your chauffeur will be waiting at baggage claim with a name sign and a hand for your luggage. Every fare is fixed and quoted up front, with no surge and no surprises.",
    ],
    benefits: [
      { icon: "plane", title: "Real-time flight tracking", desc: "We watch your flight and adjust pickup automatically for delays or early landings." },
      { icon: "clock", title: "Generous wait time", desc: "Complimentary wait time so you are never rushed through the terminal." },
      { icon: "users", title: "Meet & greet", desc: "Optional in-terminal greeting with a name sign and luggage assistance." },
      { icon: "wallet", title: "Fixed pricing", desc: "Your quote is your price — all-inclusive, with no hidden fees." },
    ],
    features: [
      "SFO, OAK & SJC coverage",
      "Private terminals & FBOs",
      "Curbside or in-terminal pickup",
      "Luggage assistance included",
      "Child seats on request",
      "24/7 availability",
    ],
    steps: [
      { title: "Reserve", desc: "Enter your flight and pickup details for an instant, fixed quote." },
      { title: "We track", desc: "We monitor your flight and dispatch your chauffeur to match your arrival." },
      { title: "Arrive", desc: "Meet your driver curbside or at baggage claim and ride in comfort." },
    ],
    idealFor: ["Business travelers", "Red-eye arrivals", "Family trips", "Group airport runs"],
    faqs: [
      { q: "Do you track my flight?", a: "Yes. We track your flight in real time and adjust the pickup automatically for delays or early arrivals, at no extra cost." },
      { q: "What is meet & greet?", a: "Your chauffeur waits inside the terminal at baggage claim with a name sign and helps with your luggage — ideal after a long flight." },
      { q: "Which airports do you serve?", a: "We serve SFO, OAK, and SJC, plus private terminals and FBOs throughout the Bay Area." },
    ],
    cta: "Book Now",
    heroImageAlt: "San Francisco International Airport terminal and control tower at sunset",
    overviewImageAlt: "Black Cadillac Escalade parked beside a private jet on the tarmac",
    heroImage: "/airport-hero.jpg",
    overviewImage: "/airport-overview.jpg",
    showcase: {
      image: "/airport-tarmac.jpg",
      alt: "Black Cadillac Escalade parked beside a private jet on an airport tarmac",
      eyebrow: "Private aviation",
      title: "Curbside to the tarmac, seamlessly",
      text: "For private flights, we coordinate directly with your FBO and time every pickup to your tail number — so your car is waiting the moment you step off the aircraft.",
    },
    gallery: {
      title: "The MiB Lane fleet, on the move",
      images: [
        { src: "/airport-gallery-1.jpg", alt: "Black Cadillac Escalade beside a Gulfstream private jet" },
        { src: "/airport-gallery-3.jpg", alt: "Black Cadillac Escalade in front of the Golden Gate Bridge" },
        { src: "/airport-gallery-4.jpg", alt: "Black Cadillac Escalade parked next to a private jet on the tarmac" },
        { src: "/airport-gallery-2.jpg", alt: "Black Cadillac Escalade in the driveway of a luxury estate" },
      ],
    },
  },
  {
    slug: "corporate-travel",
    title: "Corporate Travel",
    eyebrow: "For business",
    metaTitle: "Corporate Travel — Executive Chauffeur & Car Service",
    metaDescription:
      "Reliable, discreet corporate chauffeur service for executives, clients, and teams. Managed accounts, priority dispatch, and consolidated billing across the Bay Area.",
    heroHeadline: "Executive travel, handled with precision.",
    heroIntro:
      "Punctual, discreet chauffeured transportation for leadership, clients, and teams — from a single board meeting to a multi-city roadshow.",
    overview: [
      "Your time and reputation are on the line every time a client is picked up. We deliver on-time, professionally chauffeured travel that reflects your standards, with vehicles detailed before every ride and drivers trained in executive protocol.",
      "For companies that move often, our managed corporate accounts streamline everything — priority dispatch, consolidated monthly billing, and a dedicated account manager who knows your team's preferences.",
    ],
    benefits: [
      { icon: "briefcase", title: "Executive-class fleet", desc: "Late-model Mercedes, Cadillac, and Sprinter vehicles for any party size." },
      { icon: "clock", title: "On-time, every time", desc: "Proactive dispatch and generous buffers keep your schedule intact." },
      { icon: "wallet", title: "Consolidated billing", desc: "One clean monthly invoice with detailed trip reporting." },
      { icon: "lock", title: "Discretion guaranteed", desc: "Chauffeurs trained in privacy, confidentiality, and executive etiquette." },
    ],
    features: [
      "Managed corporate accounts",
      "Priority dispatch & support",
      "Roadshow coordination",
      "Airport & hotel transfers",
      "Executive Sprinter (mobile boardroom)",
      "Dedicated account manager",
    ],
    steps: [
      { title: "Set up an account", desc: "We create a corporate profile with your billing and travel preferences." },
      { title: "Book on demand", desc: "Reserve rides for your team by phone, email, or online in minutes." },
      { title: "One monthly invoice", desc: "Receive consolidated billing with full trip detail for easy expensing." },
    ],
    idealFor: ["Executive transportation", "Client pickups", "Investor roadshows", "Team & event travel"],
    faqs: [
      { q: "Do you offer corporate accounts?", a: "Yes. Corporate accounts include consolidated billing, priority dispatch, detailed reporting, and a dedicated account manager." },
      { q: "Can you handle multi-stop roadshows?", a: "Absolutely. We coordinate full-day, multi-stop itineraries with a dedicated chauffeur and vehicle throughout." },
      { q: "Is billing itemized for expenses?", a: "Every invoice includes detailed trip information, making expense reporting simple." },
    ],
    cta: "Get a Quote",
    heroImageAlt: "Chauffeur beside luxury cars and a private jet inside an airport hangar",
    overviewImageAlt: "Black executive vehicle detailed and ready in a private driveway",
    heroImage: "/corporate-hero-bg.jpg",
    overviewImage: "/corporate-overview.jpg",
    showcase: {
      image: "/corporate-showcase.jpg",
      alt: "Black Cadillac Escalade waiting outside an illuminated corporate tower at night",
      eyebrow: "After hours",
      title: "On call, around the clock",
      text: "Late board meetings, red-eye departures, client dinners that run long — your chauffeur is ready whenever business demands, day or night.",
    },
    gallery: {
      title: "Travel in executive comfort",
      images: [
        { src: "/corporate-gallery-1.jpg", alt: "Spacious rear cabin of an executive SUV with dual entertainment screens and black leather seats" },
        { src: "/corporate-gallery-2.jpg", alt: "Diamond-quilted rear seats of a Mercedes-Benz sedan with branded pillows" },
      ],
    },
  },
  {
    slug: "group-travel",
    title: "Group Travel",
    eyebrow: "Teams & events",
    metaTitle: "Group Travel — Luxury Group Transportation",
    metaDescription:
      "Coordinated luxury group transportation for teams, weddings, and events across the Bay Area. Sprinters, vans, and multi-vehicle logistics handled for you.",
    heroHeadline: "The whole group, moving as one.",
    heroIntro:
      "Coordinated, chauffeured transportation for corporate teams, wedding parties, and private groups — so everyone travels together and arrives on time.",
    overview: [
      "Moving a group is all about logistics, and that is exactly what we take off your plate. Whether it is ten guests or fifty across several vehicles, we plan the routing, timing, and staging so the day runs seamlessly.",
      "Choose from luxury Sprinters and vans with room to spread out, and let a single point of contact manage the entire operation from first pickup to final drop-off.",
    ],
    benefits: [
      { icon: "users", title: "Multi-vehicle coordination", desc: "Seamless logistics across as many vehicles as your group needs." },
      { icon: "luggage", title: "Room for everyone", desc: "Spacious Sprinters and vans with generous luggage capacity." },
      { icon: "calendar", title: "Dedicated planning", desc: "One coordinator manages routing, timing, and staging end-to-end." },
      { icon: "sparkles", title: "Elevated comfort", desc: "Premium interiors and a polished experience throughout." },
    ],
    features: [
      "11–14 passenger Sprinters",
      "Multi-vehicle group logistics",
      "Wedding & event transport",
      "Corporate offsites & shuttles",
      "Late-night returns",
      "Single point of contact",
    ],
    steps: [
      { title: "Share your plan", desc: "Tell us your group size, stops, and timing." },
      { title: "We coordinate", desc: "We build the vehicle plan and manage every detail." },
      { title: "Everyone arrives", desc: "Your group travels together, on schedule, in comfort." },
    ],
    idealFor: ["Corporate offsites", "Weddings & parties", "Conferences", "Group airport runs"],
    faqs: [
      { q: "How large a group can you handle?", a: "From small parties to large events across multiple vehicles — we scale the fleet to your headcount." },
      { q: "Do you coordinate multiple vehicles?", a: "Yes. A dedicated coordinator manages routing, timing, and staging across every vehicle." },
      { q: "Can you handle late-night returns?", a: "Of course — we plan return transportation around your event's schedule." },
    ],
    cta: "Get a Quote",
    heroImageAlt: "Executive reviewing documents in the back of a chauffeured vehicle beside a private jet",
    overviewImageAlt: "Black Mercedes-Benz Sprinter van on a downtown city street",
    heroImage: "/group-travel-hero-bg.jpg",
    overviewImage: "/group-overview.jpg",
    showcase: {
      image: "/group-showcase.jpg",
      alt: "Black Cadillac Escalade on a city street at dusk outside upscale storefronts",
      eyebrow: "Made for the occasion",
      title: "Arrive together, in style",
      text: "Weddings, galas, a night out for the whole team — keep your group together and let every arrival make an impression, with chauffeurs who handle the timing so no one waits.",
    },
  },
  {
    slug: "innercity-intercity",
    title: "Innercity & Intercity Rides",
    eyebrow: "Point to point",
    metaTitle: "Innercity & Intercity Rides — Point-to-Point Car Service",
    metaDescription:
      "Chauffeured point-to-point and city-to-city rides across the Bay Area with fixed, transparent pricing. Comfortable, reliable, available around the clock.",
    heroHeadline: "From across town to across the Bay.",
    heroIntro:
      "Chauffeured point-to-point rides within the city and comfortable long-distance journeys between them — with fixed pricing and zero hassle.",
    overview: [
      "Some trips are quick hops across downtown; others span cities. Either way, you get a professional chauffeur, a spotless luxury vehicle, and a fare that is fixed before you ride.",
      "Skip the parking, the ride-share surge, and the uncertainty. Tell us where you are going and settle in — we handle the route, the traffic, and the timing.",
    ],
    benefits: [
      { icon: "map", title: "Point-to-point ease", desc: "Direct, private rides anywhere in the city — no detours, no sharing." },
      { icon: "route", title: "Comfortable long hauls", desc: "Relax on longer intercity trips in a quiet, refined cabin." },
      { icon: "wallet", title: "Fixed fares", desc: "Transparent pricing quoted up front, with no surge." },
      { icon: "clock", title: "Around the clock", desc: "Available 24/7 for early flights, late nights, and everything between." },
    ],
    features: [
      "Downtown & neighborhood rides",
      "City-to-city journeys",
      "One-way or round-trip",
      "Multiple stops on request",
      "Fixed, transparent pricing",
      "24/7 availability",
    ],
    steps: [
      { title: "Enter your route", desc: "Add pickup and drop-off for an instant, fixed quote." },
      { title: "Pick your vehicle", desc: "Choose the sedan, SUV, or van that fits your trip." },
      { title: "Ride with ease", desc: "Your chauffeur arrives on time and takes it from there." },
    ],
    idealFor: ["Dinner & nights out", "Business meetings", "City-to-city travel", "Errands & appointments"],
    faqs: [
      { q: "Do you charge by distance or time?", a: "Point-to-point rides are quoted as a fixed, all-inclusive fare based on your route; hourly service is also available." },
      { q: "Can I add stops?", a: "Yes — add multiple stops when booking and we will include them in your quote." },
      { q: "How far will you travel?", a: "We serve the entire Bay Area and surrounding regions for intercity trips." },
    ],
    cta: "Book Now",
    heroImageAlt: "Black Mercedes sedan and Cadillac Escalade driving an open desert highway",
    overviewImageAlt: "Black Mercedes sedan and Cadillac Escalade on an open highway at sunset",
    heroImage: "/innercity-hero-bg.jpg",
    overviewImage: "/innercity-overview.jpg",
    showcase: {
      image: "/innercity-showcase.jpg",
      alt: "Black luxury sedan and SUV traveling a desert highway at dusk",
      eyebrow: "Any distance",
      title: "Across the Bay, or across the state",
      text: "A quick hop downtown or a long haul to another city — settle into a chauffeured cabin with fixed, transparent pricing and let the miles take care of themselves.",
    },
  },
  {
    slug: "city-to-city",
    title: "City-to-City Rides",
    eyebrow: "Long distance · Door to door",
    metaTitle: "City-to-City Rides — Long-Distance Chauffeur Service from San Francisco",
    metaDescription:
      "Private, door-to-door chauffeured rides between cities: San Francisco to Los Angeles, Sacramento, Lake Tahoe, Monterey and beyond. Fixed upfront price, one way or by the hour.",
    heroHeadline: "The next city, door to door.",
    heroIntro:
      "Long-distance rides from your front door to theirs — no terminals, no security lines, no rental counter. Just a chauffeur, a quiet cabin, and a price fixed before you leave.",
    overview: [
      "A trip from San Francisco to Sacramento, Lake Tahoe, or Los Angeles rarely starts or ends at an airport. Door to door, a chauffeured ride is often as quick as flying once you count the drive to SFO, security, boarding, and the car on the other end — and every one of those hours is yours to use.",
      "Take calls, finish the deck, or sleep the whole way. Your chauffeur plans the route, handles traffic and rest stops, and delivers you exactly where you need to be. Book one way at a fixed upfront price, or keep the car by the hour for a day of meetings in another city.",
    ],
    benefits: [
      { icon: "route", title: "Door to door", desc: "Picked up at your address, dropped at theirs — no terminals, transfers, or parking." },
      { icon: "briefcase", title: "Work or rest", desc: "A quiet, spacious cabin turns hours on the road into hours you can actually use." },
      { icon: "wallet", title: "Fixed upfront price", desc: "One all-inclusive fare quoted before you book — no surge and no hidden fees." },
      { icon: "clock", title: "One way or by the hour", desc: "Ride straight through, or keep your chauffeur on hand for the day." },
    ],
    features: [
      "San Francisco to Los Angeles",
      "Sacramento & Lake Tahoe",
      "Monterey, Carmel & Napa",
      "Rest & meal stops on request",
      "Luggage assistance included",
      "Sedans, SUVs & Sprinter vans",
    ],
    steps: [
      { title: "Enter both cities", desc: "Add your pickup and drop-off addresses, date, and time for a fixed quote." },
      { title: "Choose your vehicle", desc: "Pick the sedan, SUV, or van that suits your party and luggage." },
      { title: "Settle in", desc: "Your chauffeur arrives on time and takes care of every mile between." },
    ],
    idealFor: ["Business trips between cities", "Weekends in Tahoe or Napa", "Moving between offices", "Travelers who skip short flights"],
    faqs: [
      { q: "Which cities do you drive to?", a: "We regularly drive from the Bay Area to Los Angeles, Sacramento, Lake Tahoe, Monterey, Carmel, Napa, Fresno, and Santa Barbara — and we're happy to quote other destinations on request." },
      { q: "How is a city-to-city ride priced?", a: "One way rides get a fixed, all-inclusive fare based on your route, quoted before you book — no surge and no hidden fees. If you'd rather keep the car with you, book by the hour instead." },
      { q: "Can we stop along the way?", a: "Of course. Tell your chauffeur when you'd like a break for coffee, a meal, or a stretch — or add planned stops when you book." },
      { q: "Is it really faster than flying?", a: "For many trips under about 400 miles, yes. Once you add the ride to the airport, security, boarding, and getting a car at the other end, door-to-door driving often matches the total time — without the hassle." },
    ],
    cta: "Book Now",
    heroImageAlt: "Passenger working in the leather back seat of a chauffeured car with a briefcase beside them",
    overviewImageAlt: "Black Mercedes sedan and Cadillac Escalade on an open highway at sunset",
    heroImage: "/cta-interior.jpg",
    overviewImage: "/innercity-overview.jpg",
  },
  {
    slug: "special-tours",
    title: "Special Tours",
    eyebrow: "Napa · Sonoma & beyond",
    metaTitle: "Special Tours — Napa & Sonoma Wine Country Chauffeur",
    metaDescription:
      "Private, chauffeured wine-country tours and custom sightseeing itineraries across Napa, Sonoma, and the Bay Area. A curated day, planned around you.",
    heroHeadline: "Curated days, chauffeured your way.",
    heroIntro:
      "Private wine-country tours and bespoke sightseeing itineraries — an unhurried day with a knowledgeable chauffeur handling every detail.",
    overview: [
      "Spend the day tasting, exploring, and celebrating — not driving or navigating. Our chauffeurs know Napa and Sonoma intimately, from the marquee estates to the hidden gems, and build the day around your pace and preferences.",
      "Prefer city sightseeing or a custom route? We will design an itinerary just for you, with reservations, timing, and logistics taken care of from start to finish.",
    ],
    benefits: [
      { icon: "grape", title: "Napa & Sonoma expertise", desc: "Chauffeurs who know the region's best wineries and routes." },
      { icon: "calendar", title: "Custom itineraries", desc: "A day designed around your tastes, pace, and reservations." },
      { icon: "sparkles", title: "Effortless & unhurried", desc: "Relax and enjoy — we handle routing, timing, and details." },
      { icon: "users", title: "Group-friendly", desc: "Sedans, SUVs, and Sprinters for couples or larger parties." },
    ],
    features: [
      "Napa & Sonoma wine tours",
      "Custom sightseeing routes",
      "Winery reservations & timing",
      "Full-day flexibility",
      "Group-ready vehicles",
      "Refreshments on request",
    ],
    steps: [
      { title: "Tell us your vision", desc: "Share your interests, group size, and must-see stops." },
      { title: "We craft the day", desc: "We build an itinerary with routing and reservations handled." },
      { title: "Just enjoy", desc: "Sit back while your chauffeur takes care of everything." },
    ],
    idealFor: ["Wine tours", "Anniversaries & celebrations", "Sightseeing days", "Corporate outings"],
    faqs: [
      { q: "Can you plan the winery stops?", a: "Yes — we help build the itinerary and can coordinate reservations and timing for you." },
      { q: "How many people can join?", a: "From couples in a sedan to larger groups in a luxury Sprinter, we size the vehicle to your party." },
      { q: "Are tours full-day?", a: "Tours are flexible — a half day, full day, or a custom duration to suit your plans." },
    ],
    cta: "Get a Quote",
    heroImageAlt: "Black Cadillac Escalade parked at a Napa vineyard during golden hour",
    heroImage: "/special-tours-hero-bg.jpg",
    overviewImageAlt: "Sunlit interior of a luxury vehicle with quilted leather seats",
    overviewImage: "/special-tours-overview.jpg",
    showcase: {
      image: "/special-tours-showcase.jpg",
      alt: "Black Cadillac Escalade waiting outside a string-lit restaurant at night",
      eyebrow: "Dining & nightlife",
      title: "The evening is yours",
      text: "Dinner reservations, a night at the theater, a progressive tasting across town — your chauffeur waits while you enjoy, then whisks you to the next stop with no parking and no waiting.",
    },
  },
  {
    slug: "chauffeur-services",
    title: "Chauffeur Services",
    eyebrow: "Hourly & as-directed",
    metaTitle: "Chauffeur Services — Hourly & As-Directed Car Service",
    metaDescription:
      "Hire a dedicated professional chauffeur by the hour across the Bay Area. Unlimited stops, complete flexibility, and total discretion.",
    heroHeadline: "A dedicated chauffeur, entirely yours.",
    heroIntro:
      "Reserve a professional driver and luxury vehicle by the hour — for meetings, shopping, dining, or a full day on call, with unlimited stops.",
    overview: [
      "When your plans are fluid, hourly service keeps a chauffeur and vehicle at your disposal for as long as you need. Add stops on the fly, extend on the day, and never think about parking or ride-share again.",
      "Every chauffeur is background-checked, professionally trained, and briefed on your preferences — delivering the kind of discreet, polished service reserved for the most discerning clients.",
    ],
    benefits: [
      { icon: "clock", title: "By the hour", desc: "A dedicated driver and vehicle for as long as your day requires." },
      { icon: "map", title: "Unlimited stops", desc: "Add destinations freely — no re-booking, no extra coordination." },
      { icon: "shield", title: "Vetted chauffeurs", desc: "Background-checked, trained, and briefed on your preferences." },
      { icon: "lock", title: "Total discretion", desc: "Privacy and professionalism from first pickup to final stop." },
    ],
    features: [
      "Hourly & as-directed service",
      "Unlimited stops",
      "3–4 hour minimums",
      "All vehicle classes",
      "Same-day extensions (subject to availability)",
      "Discreet, trained chauffeurs",
    ],
    steps: [
      { title: "Choose your hours", desc: "Select your vehicle and the hours you will need." },
      { title: "Set the agenda", desc: "Give your chauffeur the plan — or improvise as you go." },
      { title: "Ride all day", desc: "Your driver stays with you, stop after stop." },
    ],
    idealFor: ["Business days", "Shopping & dining", "Special occasions", "VIP guests"],
    faqs: [
      { q: "Is there a minimum booking?", a: "Hourly service typically starts at a 3–4 hour minimum, depending on the vehicle." },
      { q: "Can I add stops during the ride?", a: "Yes — one of the biggest advantages of hourly service is unlimited, flexible stops." },
      { q: "Can I extend on the day?", a: "Often, yes — extensions are subject to availability, and your chauffeur will do their best to accommodate." },
    ],
    cta: "Book Now",
    heroImageAlt: "Professional chauffeur opening the door of a black Cadillac Escalade on a lantern-lit night street",
    overviewImageAlt: "Black Cadillac Escalade parked outside a modern glass office building at dusk",
    heroImage: "/chauffeur-hero-bg.jpg",
    overviewImage: "/chauffeur-overview.jpg",
    showcase: {
      image: "/chauffeur-showcase.jpg",
      alt: "Chauffeur opening the rear door of a black Escalade outside a lit office tower at dusk",
      eyebrow: "At your service",
      title: "Door held, details handled",
      text: "From the first pickup to the last drop-off, your chauffeur anticipates every stop — waiting on standby, handling the doors, and keeping your day moving exactly on your terms.",
    },
  },
  {
    slug: "ski-transfers",
    title: "Ski Transfers",
    eyebrow: "Tahoe & the mountains",
    metaTitle: "Ski Transfers — Tahoe & Mountain Resort Car Service",
    metaDescription:
      "Spacious, all-weather chauffeured ski transfers from the Bay Area to Tahoe and mountain resorts, with room for gear and door-to-door service.",
    heroHeadline: "From the Bay to the slopes.",
    heroIntro:
      "Spacious, all-weather chauffeured transfers to Tahoe and the mountains — with room for gear and a warm, comfortable ride, door-to-door.",
    overview: [
      "Trade the winter drive for a relaxed ride. Our all-weather vehicles handle the mountain roads while you unwind, and there is plenty of room for skis, boards, boots, and bags.",
      "We will get you resort door-to-door on your schedule, so you arrive rested and ready for the first run — and just as comfortably back home.",
    ],
    benefits: [
      { icon: "luggage", title: "Room for gear", desc: "Generous space for skis, boards, and luggage." },
      { icon: "snowflake", title: "All-weather ready", desc: "Capable vehicles and experienced chauffeurs for mountain roads." },
      { icon: "map", title: "Door-to-door", desc: "Resort-to-residence service on your schedule." },
      { icon: "sparkles", title: "Warm & comfortable", desc: "A relaxed, climate-controlled cabin for the long ride." },
    ],
    features: [
      "Tahoe & mountain resorts",
      "Extra gear & luggage space",
      "All-weather vehicles",
      "Resort door-to-door",
      "Round-trip scheduling",
      "Group-ready Sprinters",
    ],
    steps: [
      { title: "Book your transfer", desc: "Share your resort, dates, and group size." },
      { title: "Pack up", desc: "We arrive with room for all your gear." },
      { title: "Hit the slopes", desc: "Relax on the ride and arrive ready to ski." },
    ],
    idealFor: ["Tahoe ski trips", "Group getaways", "Family mountain travel", "Resort transfers"],
    faqs: [
      { q: "Is there room for ski equipment?", a: "Yes — our SUVs and Sprinters have generous space for skis, boards, and luggage." },
      { q: "Do you drive in winter conditions?", a: "Our vehicles and chauffeurs are equipped and experienced for mountain and winter roads." },
      { q: "Do you offer round-trip service?", a: "Yes — we schedule both your outbound and return transfers around your trip." },
    ],
    cta: "Book Now",
    heroImageAlt: "Black Cadillac Escalade with ski racks passing a lit mountain lodge at dusk",
    overviewImageAlt: "Cadillac Escalade with rear hatch open, loaded with skis and gear in the snow",
    heroImage: "/ski-transfers-hero-bg.jpg",
    overviewImage: "/ski-transfers-overview.jpg",
    overviewImagePosition: "center 68%",
    showcase: {
      image: "/ski-transfers-showcase.jpg",
      alt: "Black Cadillac Escalade with roof-mounted skis driving a snowy mountain forest road",
      eyebrow: "Door to the slopes",
      title: "Straight to the village",
      text: "We drop you right at the base — skis on the roof, bags handled, cabin warm — so you step out steps from the lifts instead of hunting for parking after a long mountain drive.",
    },
  },
  {
    slug: "van-service",
    title: "Bus Charter & Van Services",
    eyebrow: "Charter buses & vans",
    metaTitle: "Bus Charter & Van Services — Group Transportation",
    metaDescription:
      "Charter bus and executive van transportation for groups, events, conferences, and airport runs across the Bay Area — from executive Sprinters to full-size motor coaches.",
    heroHeadline: "Room for everyone — and everything.",
    heroIntro:
      "From executive Sprinter vans to full-size charter buses, we move groups of every size in one seamless, elevated ride — for events, conferences, tours, and group airport runs.",
    overview: [
      "When the group is big and the standards are high, our vans and charter buses keep everyone together in comfort. Spacious seating, generous luggage room, and premium interiors make even long rides feel effortless.",
      "From executive Sprinters set up as mobile boardrooms to full-size coaches for large parties, we match the vehicle to your headcount and occasion — and handle the logistics from first pickup to last.",
    ],
    benefits: [
      { icon: "users", title: "Groups of any size", desc: "From executive vans to full-size charter buses — sized to your party." },
      { icon: "luggage", title: "Ample luggage room", desc: "Plenty of space for bags, gear, and equipment." },
      { icon: "briefcase", title: "Executive Sprinters", desc: "Mobile-boardroom setups for productive travel." },
      { icon: "sparkles", title: "Premium comfort", desc: "Refined interiors, climate control, and thoughtful touches." },
    ],
    features: [
      "Executive Sprinter vans",
      "Minibuses & motor coaches",
      "Group airport transfers",
      "Corporate & conference shuttles",
      "Events & tours",
      "Ample luggage capacity",
    ],
    steps: [
      { title: "Tell us your group", desc: "Share your headcount, stops, and timing." },
      { title: "We match the vehicle", desc: "We assign the right van or charter bus for your trip." },
      { title: "Travel together", desc: "Everyone rides in comfort, on one schedule." },
    ],
    idealFor: ["Large group charters", "Corporate & conference shuttles", "Wine & sightseeing tours", "Group airport runs"],
    faqs: [
      { q: "How many people can you carry?", a: "From executive vans seating up to 14 to full-size charter buses for 50-plus guests, we scale the vehicle to your group." },
      { q: "Do you offer executive Sprinters?", a: "Yes — executive Sprinters feature conference-style seating, power, and premium amenities." },
      { q: "Can you handle multi-day events?", a: "Absolutely — we coordinate shuttles and charters across multi-day conferences, events, and tours." },
    ],
    cta: "Get a Quote",
    heroImageAlt: "Black luxury Mercedes Sprinter van on a downtown street",
    overviewImageAlt: "Black Mercedes-Benz Sprinter van on a downtown San Francisco street at dusk",
    heroVideo: "/bus-hero.mp4",
    overviewImage: "/van-overview.jpg",
    showcase: {
      image: "/van-showcase.jpg",
      alt: "Charter bus crossing toward the Golden Gate Bridge at sunrise",
      eyebrow: "Any route, any hour",
      title: "The Bay Area, together",
      text: "From an early crossing over the Golden Gate to a late run back downtown, we keep your whole group moving as one — comfortable, on schedule, and in a vehicle sized exactly to the party.",
    },
    gallery: {
      title: "On the road with MiB Lane",
      images: [
        { src: "/van-gallery-1.jpg", alt: "Black Mercedes-Benz Sprinter van moving through downtown San Francisco traffic" },
        { src: "/van-gallery-2.jpg", alt: "Charter bus and traffic near the Golden Gate Bridge at dusk" },
      ],
    },
  },
];

export function getService(slug: string): ServiceContent | null {
  return SERVICES.find((s) => s.slug === slug) ?? null;
}

export const SERVICE_SLUGS = SERVICES.map((s) => s.slug);

export interface DeepDiveBlock {
  heading: string;
  body: string;
}
export interface DeepDive {
  title: string;
  lead: string;
  blocks: DeepDiveBlock[];
}

/** Longer-form, original prose that gives each service page real depth. */
export const DEEP_DIVE: Record<string, DeepDive> = {
  "airport-transfers": {
    title: "Airport travel, without the stress",
    lead: "Whether you're catching a red-eye or landing after a long haul, we take the friction out of getting to and from the airport.",
    blocks: [
      {
        heading: "A calmer way to fly",
        body: "Airport days are stressful enough on their own. From the moment you book, we track your flight, plan the route around real traffic, and have a professional chauffeur ready — so you move straight from your door to the terminal, or from baggage claim to a waiting car, without a single line or worry.",
      },
      {
        heading: "Meet & greet, done right",
        body: "Arriving somewhere new, or stepping off a long flight, is far easier with a friendly face waiting. Add in-terminal meet & greet and your chauffeur will be there at baggage claim with a name sign and a hand for your bags, guiding you to a spotless vehicle just steps away.",
      },
      {
        heading: "Every Bay Area airport — plus private terminals",
        body: "We cover SFO, OAK, and SJC for commercial flights, and coordinate seamlessly with private terminals and FBOs for private aviation. Whichever gate you fly from, your ground transportation is timed to the minute so there's never a gap between the tarmac and the road.",
      },
    ],
  },
  "corporate-travel": {
    title: "Business travel, elevated",
    lead: "One reliable partner for every trip your company takes — from a single executive ride to nationwide event transportation.",
    blocks: [
      {
        heading: "Streamline your business travel",
        body: "Give your team a single, dependable transportation partner. From daily executive rides to company-wide events, we handle the scheduling, dispatch, and billing so your people can focus on the work that matters — consistent vehicles, consistent standards, and one point of contact for all of it.",
      },
      {
        heading: "Airport & private aviation transfers",
        body: "Seamless connections between the terminal and the tarmac. We coordinate pickups and drop-offs at SFO, OAK, SJC, and private FBOs, timing each transfer to your flight — commercial or private — so there's never a gap between wheels-up and door-to-door service.",
      },
      {
        heading: "Roadshows & back-to-back days",
        body: "Investor roadshows and packed meeting schedules demand precision. A dedicated chauffeur and vehicle stay with your team for the entire day, adapting to changes on the fly and keeping every appointment on time — with the discretion your business expects.",
      },
      {
        heading: "Accounts built for how companies work",
        body: "A managed corporate account brings priority dispatch, consolidated monthly billing, and detailed trip reporting, plus a dedicated account manager who learns your team's preferences and handles the details — so booking is effortless and expensing is painless.",
      },
    ],
  },
  "group-travel": {
    title: "Group logistics, handled for you",
    lead: "Moving a group is all about coordination — so we make it the easy part, from the first pickup to the final drop-off.",
    blocks: [
      {
        heading: "Logistics, handled",
        body: "Coordinating a group is the hard part; we make it the easy part. Tell us the headcount, the stops, and the timing, and we build a vehicle plan that keeps everyone together and on schedule — whether that's a single Sprinter or a small fleet moving in sync.",
      },
      {
        heading: "Comfort for the whole party",
        body: "No one wants to arrive cramped. Our luxury Sprinters and vans offer generous seating, room for luggage, and premium interiors, so even a long ride feels like part of the experience rather than just a means to an end.",
      },
      {
        heading: "One point of contact",
        body: "From the first quote to the last mile, a single coordinator manages your group's transportation. That means clear communication, quick adjustments, and no scrambling between drivers on the day of your event.",
      },
    ],
  },
  "innercity-intercity": {
    title: "City and intercity rides, elevated",
    lead: "Private, direct, and fixed-price — whether you're crossing downtown or travelling to the next city.",
    blocks: [
      {
        heading: "Private, direct, on your schedule",
        body: "Skip shared rides and surge pricing. Every trip is a private, direct journey in a luxury vehicle, quoted at a fixed fare before you travel — whether it's five minutes across downtown or an hour to the next city.",
      },
      {
        heading: "Built for longer journeys",
        body: "Intercity travel should be a pleasure, not a chore. Settle into a quiet, refined cabin, get work done or simply relax, and let a professional chauffeur handle the miles, the traffic, and the timing.",
      },
      {
        heading: "Ready whenever you are",
        body: "Early flights, late dinners, last-minute plans — we're available around the clock. Book ahead or on short notice and a chauffeur will be there, on time, every time.",
      },
    ],
  },
  "city-to-city": {
    title: "Long distance, without the airport",
    lead: "When the destination is a few hours away, the most comfortable way there is often the road — in a private car, with someone else at the wheel.",
    blocks: [
      {
        heading: "Skip the short-haul flight",
        body: "A one-hour flight to Los Angeles quietly becomes a five-hour day once you add the ride to SFO, security, boarding, and finding a car on landing. A chauffeured ride leaves from your door when you're ready and arrives at your destination's door — no lines, no gate changes, and no luggage limits.",
      },
      {
        heading: "Hours you can use",
        body: "The miles between cities are yours. Hold calls in a quiet cabin, spread out your documents, or simply recline and rest. You arrive ready for the meeting, the dinner, or the weekend — not worn out from the journey.",
      },
      {
        heading: "One way or by the hour",
        body: "For a straight run to Sacramento or Lake Tahoe, book one way and get a fixed, upfront price with no hidden fees. For a day of meetings in another city, book by the hour and keep your chauffeur and vehicle with you until it's time to head home.",
      },
    ],
  },
  "special-tours": {
    title: "A day designed around you",
    lead: "Wine country and beyond — private, chauffeured experiences planned to your taste and pace.",
    blocks: [
      {
        heading: "Wine country, without the wheel",
        body: "The whole point of a wine day is to savour it. Our chauffeurs know Napa and Sonoma intimately and take care of the driving, routing, and timing while you focus on the tastings, the views, and the company.",
      },
      {
        heading: "An itinerary made for you",
        body: "Iconic estates or off-the-map gems? A leisurely lunch or a full, ambitious day? We build the route around your tastes and can coordinate reservations, so everything flows exactly as you imagined.",
      },
      {
        heading: "Beyond the vineyards",
        body: "Special tours aren't limited to wine country. From city sightseeing to custom day trips, tell us where you'd like to go and we'll craft a private, chauffeured experience around it.",
      },
    ],
  },
  "chauffeur-services": {
    title: "A driver at your command",
    lead: "Hourly and as-directed service that puts a professional chauffeur and luxury vehicle entirely at your disposal.",
    blocks: [
      {
        heading: "Your day, your way",
        body: "Hourly service puts a chauffeur and vehicle entirely at your disposal. Run errands, move between meetings, shop, dine, or simply keep a driver on call — with the freedom to change plans as the day unfolds.",
      },
      {
        heading: "Unlimited stops, zero friction",
        body: "No re-booking and no renegotiating. Add as many stops as you like and your chauffeur adapts in real time, keeping the vehicle ready and the experience seamless from the first stop to the last.",
      },
      {
        heading: "Discretion as standard",
        body: "Every chauffeur is background-checked, professionally trained, and briefed on your preferences. Expect privacy, punctuality, and the polished, understated service the most discerning clients rely on.",
      },
    ],
  },
  "ski-transfers": {
    title: "The easiest way to the slopes",
    lead: "Spacious, all-weather transfers to Tahoe and the mountains, with room for every ski and bag.",
    blocks: [
      {
        heading: "Leave the winter driving to us",
        body: "Mountain roads and snow are no way to start a ski trip. Our all-weather vehicles and experienced chauffeurs handle the drive to Tahoe and beyond, so you arrive relaxed instead of rattled.",
      },
      {
        heading: "Room for all your gear",
        body: "Skis, boards, boots, and bags — there's space for everything. Our SUVs and Sprinters are built to carry a full group and their equipment comfortably, with no games of luggage Tetris.",
      },
      {
        heading: "Door-to-door, both ways",
        body: "We collect you from home and deliver you to the resort on your schedule, then bring you back just as smoothly. Round-trip transfers mean one less thing to think about on either end of the trip.",
      },
    ],
  },
  "van-service": {
    title: "Charter buses and vans for the whole group",
    lead: "From executive Sprinters to full-size motor coaches — keeping everyone, and everything, together in comfort.",
    blocks: [
      {
        heading: "The group, together",
        body: "Splitting a group across several cars is a hassle no one enjoys. Our vans and charter buses keep everyone in one vehicle, arriving together, on the same schedule, in the same premium comfort.",
      },
      {
        heading: "A mobile boardroom",
        body: "Executive Sprinters are configured for productivity, with conference-style seating, power, and premium amenities. Turn transit time into working time on the way to your next meeting or event.",
      },
      {
        heading: "Sized to any headcount",
        body: "From executive vans for a small team to full-size motor coaches for fifty-plus, we right-size the vehicle to your group — ideal for conference shuttles, group airport runs, tours, and large events, bags and all.",
      },
    ],
  },
};
