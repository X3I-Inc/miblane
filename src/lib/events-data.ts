/**
 * Curated list of signature Bay Area events MiB Lane provides transportation for.
 * Powers the navbar dropdown, the /events index, and the /events/[slug] detail pages.
 * Event facts (dates, venues, lineups) are sourced from the official event sites.
 */
export interface EventFaq {
  q: string;
  a: string;
}

export interface SignatureEvent {
  slug: string;
  name: string;
  category: string;
  /** Short recurring timeframe, e.g. "September". */
  timeframe: string;
  venue: string;
  city: string;
  /** Specific dates for the upcoming edition. */
  dates: string;
  /** Street address or area. */
  location: string;
  /** One-line summary for cards and the dropdown. */
  blurb: string;
  /** Two-paragraph "about the event" copy for the detail page. */
  about: string[];
  /** Label above the highlights list, e.g. "2026 headliners" or "What to expect". */
  highlightsLabel: string;
  highlights: string[];
  faqs: EventFaq[];
  /** Optional full-bleed hero background image (public path). */
  heroImage?: string;
  /** Optional full-width showcase band with an overlaid caption. */
  showcase?: {
    image: string;
    alt: string;
    eyebrow: string;
    title: string;
    text: string;
    /** Background crop anchor for the band. Defaults to center. */
    imagePosition?: "top" | "center" | "bottom";
  };
  /** Optional photo gallery grid. */
  gallery?: {
    title: string;
    images: { src: string; alt: string }[];
  };
}

export const SIGNATURE_EVENTS: SignatureEvent[] = [
  {
    slug: "dreamforce",
    name: "Salesforce Dreamforce",
    category: "Conference",
    timeframe: "September",
    venue: "Moscone Center",
    city: "San Francisco",
    dates: "September 15–17, 2026",
    location: "747 Howard St, San Francisco",
    blurb:
      "The year's largest software conference brings tens of thousands downtown. We handle executive arrivals, team shuttles, and client hospitality across the week.",
    about: [
      "Dreamforce is the largest software conference in the world, drawing tens of thousands of Salesforce customers, partners, and developers to downtown San Francisco each fall. Keynotes, hands-on training, and product reveals span the Moscone campus and spill into hotels and venues across the city.",
      "With San Francisco at capacity and the Moscone corridor at its busiest, a dedicated chauffeur keeps executives and teams moving between sessions, client dinners, and after-hours events — on time, and without the rideshare scramble.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "Tens of thousands of attendees across the Moscone campus",
      "Keynotes on AI agents, Data Cloud, and CRM",
      "Client dinners and after-parties citywide",
      "Peak downtown traffic and hotel demand",
    ],
    faqs: [
      {
        q: "When should I book Dreamforce transportation?",
        a: "As early as possible. The week fills hotels and cars across the city, so we recommend reserving several weeks ahead to lock in vehicles and rates.",
      },
      {
        q: "Can you handle multiple stops between Moscone and events?",
        a: "Yes. A dedicated chauffeur stays with you throughout the day, moving between the convention center, meetings, and dinners on your schedule.",
      },
      {
        q: "Do you provide airport transfers for Dreamforce?",
        a: "Absolutely — we coordinate SFO, OAK, and SJC pickups timed to your flight, with optional meet-and-greet on arrival.",
      },
    ],
    heroImage: "/event-dreamforce-hero.jpg",
    showcase: {
      image: "/event-dreamforce-showcase.jpg",
      alt: "Executive arriving from a private jet to a waiting black car",
      eyebrow: "Arrivals & airport transfers",
      title: "From the tarmac to the keynote",
      text: "Flying in for Dreamforce? We track your flight and have a chauffeur waiting at SFO, OAK, SJC, or the FBO — then straight to your hotel or the Moscone campus, on schedule.",
    },
    gallery: {
      title: "Dreamforce, handled",
      images: [
        { src: "/event-dreamforce-gallery-1.jpg", alt: "Dreamforce attendees gathered beneath the Salesforce Tower at dusk" },
        { src: "/event-dreamforce-gallery-2.jpg", alt: "Evening traffic streaking past the Golden Gate Bridge" },
      ],
    },
  },
  {
    slug: "nvidia-gtc",
    name: "NVIDIA GTC",
    category: "Conference",
    timeframe: "March",
    venue: "San Jose McEnery Convention Center",
    city: "San Jose",
    dates: "March 16–19, 2026",
    location: "150 W San Carlos St, San Jose",
    blurb:
      "The AI industry's flagship gathering. Reliable transfers for speakers, executives, and delegations between the airports and the convention center.",
    about: [
      "GTC is NVIDIA's flagship AI conference and one of the most important gatherings in technology, bringing developers, researchers, and business leaders to San Jose for keynotes and sessions spanning agentic AI, AI factories, robotics, and accelerated computing.",
      "We provide dependable transfers between SFO, SJC, and Silicon Valley hotels and the convention center, plus dedicated cars for executives and delegations working through a packed schedule of sessions and meetings.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "NVIDIA's premier global AI conference",
      "Keynotes, technical sessions, and training labs",
      "Executives and delegations from across tech",
      "Heavy Silicon Valley hotel and airport demand",
    ],
    faqs: [
      {
        q: "Do you serve both SFO and SJC for GTC?",
        a: "Yes — we cover SFO, SJC, and OAK, timing every pickup to your flight and routing straight to San Jose.",
      },
      {
        q: "Can you shuttle a team between hotels and the convention center?",
        a: "We run dedicated cars and Sprinters between Silicon Valley hotels and the McEnery Convention Center on your schedule.",
      },
      {
        q: "Is hourly service available during the conference?",
        a: "Yes. Reserve a chauffeur by the hour for back-to-back meetings and dinners across the week.",
      },
    ],
    heroImage: "/event-nvidia-gtc-hero.jpg",
    gallery: {
      title: "GTC, handled",
      images: [
        { src: "/event-nvidia-gtc-gallery-1.jpg", alt: "Evening keynote gathering on the NVIDIA campus at dusk" },
        { src: "/event-nvidia-gtc-gallery-2.jpg", alt: "Executive reviewing documents in the back of a chauffeured vehicle" },
      ],
    },
  },
  {
    slug: "rsa-conference",
    name: "RSA Conference",
    category: "Conference",
    timeframe: "Spring",
    venue: "Moscone Center",
    city: "San Francisco",
    dates: "March 23–26, 2026",
    location: "747 Howard St, San Francisco",
    blurb:
      "The world's leading cybersecurity event. Discreet, on-time chauffeured travel for executives and client meetings throughout the conference.",
    about: [
      "RSA Conference is the world's leading cybersecurity event, gathering tens of thousands of security professionals, executives, and researchers at Moscone Center each spring for keynotes, briefings, and a sprawling expo floor.",
      "Discretion and punctuality matter when your days are back-to-back with executives and clients. We provide professional chauffeured travel between Moscone, hotels, and meetings, with the privacy your conversations deserve.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "The world's leading cybersecurity conference",
      "Keynotes, briefings, and a major expo",
      "Executive meetings across downtown",
      "Peak Moscone-area traffic",
    ],
    faqs: [
      {
        q: "Do you offer discreet executive service?",
        a: "Yes. Our chauffeurs are trained in privacy and executive etiquette — ideal for confidential conversations between meetings.",
      },
      {
        q: "Can you coordinate a full day of meetings?",
        a: "Absolutely. A dedicated car and chauffeur stay with you all day, moving between Moscone, hotels, and client offices.",
      },
      {
        q: "How far ahead should we book?",
        a: "Book early — RSA week strains vehicle availability across the city. Several weeks' notice secures the best options.",
      },
    ],
    heroImage: "/event-rsa-conference-hero.jpg",
    gallery: {
      title: "Around the city, on schedule",
      images: [
        { src: "/event-rsa-conference-gallery-1.jpg", alt: "Executive stepping into a black sedan on a downtown San Francisco street at golden hour" },
        { src: "/event-rsa-conference-gallery-2.jpg", alt: "Black Mercedes-Benz Sprinter van driving down Market Street in San Francisco" },
      ],
    },
  },
  {
    slug: "jpm-healthcare",
    name: "JPMorgan Healthcare Conference",
    category: "Conference",
    timeframe: "January",
    venue: "The Westin St. Francis",
    city: "San Francisco",
    dates: "January 12–15, 2026",
    location: "335 Powell St, San Francisco (Union Square)",
    blurb:
      "The biggest week in healthcare investing. Dedicated cars and account management for back-to-back meetings across Union Square and beyond.",
    about: [
      "The J.P. Morgan Healthcare Conference is the largest and most influential healthcare investment symposium in the industry, filling Union Square and the surrounding blocks with executives, investors, and emerging companies for a famously intense week each January.",
      "Meetings run back-to-back across hotels and offices, often minutes apart. A dedicated car, a chauffeur who knows the routes, and a single point of contact keep your team on time through the city's tightest schedule of the year.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "The biggest week in healthcare investing",
      "Back-to-back meetings around Union Square",
      "Thousands of executives and investors citywide",
      "Extremely tight schedules and winter weather",
    ],
    faqs: [
      {
        q: "Can you keep up with back-to-back meetings?",
        a: "Yes — this is exactly what we plan for. A dedicated chauffeur and vehicle stay on standby, moving you between meetings the moment each wraps.",
      },
      {
        q: "Do you offer managed accounts for our team?",
        a: "We do. Corporate accounts include priority dispatch, consolidated billing, and a dedicated account manager for the week.",
      },
      {
        q: "Is Union Square access difficult during JPM week?",
        a: "It's the busiest week of the year around the Westin St. Francis. Our chauffeurs know the staging and drop-off points to keep you moving.",
      },
    ],
    heroImage: "/event-jpm-healthcare-hero.jpg",
    showcase: {
      image: "/event-jpm-healthcare-showcase.jpg",
      alt: "Executive arriving by private jet to a waiting black car",
      eyebrow: "Executive arrivals",
      title: "Wheels-up to Union Square",
      text: "Flying in for JPM week? We track your flight and stage a car at SFO, OAK, SJC, or the FBO — then straight to your Union Square hotel, ready for the first meeting of the morning.",
      imagePosition: "top",
    },
  },
  {
    slug: "outside-lands",
    name: "Outside Lands",
    category: "Music Festival",
    timeframe: "August",
    venue: "Golden Gate Park",
    city: "San Francisco",
    dates: "August 7–9, 2026",
    location: "Golden Gate Park, San Francisco",
    blurb:
      "Three days of music in Golden Gate Park. Group rides and door-to-door transfers that skip the parking and the rideshare surge.",
    about: [
      "Outside Lands turns Golden Gate Park into a three-day celebration of music, food, and wine each August, drawing tens of thousands of fans to one of San Francisco's most beloved festivals.",
      "Parking near the park is scarce and rideshare surges after each headliner. We drop your group right at the gates and are waiting when the last set ends — no surge, no walk in the fog, no waiting.",
    ],
    highlightsLabel: "2026 headliners",
    highlights: [
      "Charli xcx",
      "Rüfüs Du Sol",
      "The Strokes",
      "The xx",
      "Turnstile",
      "Labrinth",
    ],
    faqs: [
      {
        q: "Where will you drop us off for Outside Lands?",
        a: "We drop as close to the festival gates as road closures allow, and arrange a clear pickup point for the end of the night.",
      },
      {
        q: "Can you pick us up after the headliner?",
        a: "Yes. Your chauffeur is on standby for a late pickup, so you skip the post-show rideshare surge entirely.",
      },
      {
        q: "Do you have vehicles for a larger group?",
        a: "Absolutely — from sedans and SUVs to Sprinters, we size the vehicle to your whole party.",
      },
    ],
    heroImage: "/event-outside-lands-hero.jpg",
    gallery: {
      title: "Skip the lot, not the set",
      images: [
        { src: "/event-outside-lands-gallery-1.jpg", alt: "DJ performing to a crowd at an Outside Lands festival stage in Golden Gate Park" },
        { src: "/event-outside-lands-gallery-2.jpg", alt: "Black Cadillac Escalade waiting by palm trees and festival lights at night" },
      ],
    },
  },
  {
    slug: "fleet-week",
    name: "Fleet Week",
    category: "Festival",
    timeframe: "October",
    venue: "The Waterfront",
    city: "San Francisco",
    dates: "October 4–12, 2026 (air show Oct 9–11)",
    location: "The Embarcadero, San Francisco",
    blurb:
      "Air shows and celebrations along the Embarcadero. Comfortable group transportation around the city's busiest weekend of road closures.",
    about: [
      "San Francisco Fleet Week fills the waterfront each October with the Blue Angels air show, a parade of ships, and family events along the Embarcadero. In 2026 it also serves as the official West Coast celebration of the U.S. Navy's 250th anniversary.",
      "The waterfront closes to traffic and crowds pack the piers. We handle the road closures and staging for you, delivering your group comfortably to the best vantage points and back.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "The Blue Angels air show over the Bay",
      "Parade of ships along the waterfront",
      "U.S. Navy 250th anniversary celebration",
      "Extensive Embarcadero road closures",
    ],
    faqs: [
      {
        q: "How do road closures affect pickup and drop-off?",
        a: "Our chauffeurs plan around the Embarcadero closures, using the best available access points to get you as close as possible.",
      },
      {
        q: "Can you handle a group for the air show weekend?",
        a: "Yes — group vehicles and Sprinters are ideal for the busy Oct 9–11 air show weekend.",
      },
      {
        q: "Is this a good option for families?",
        a: "It's one of the easiest ways to enjoy Fleet Week with kids — no parking hunt, no long walks through the crowds.",
      },
    ],
    heroImage: "/event-fleet-week-hero.jpg",
    gallery: {
      title: "Best seats on the waterfront",
      images: [
        { src: "/event-fleet-week-gallery-1.jpg", alt: "Black Cadillac Escalade parked near the Golden Gate Bridge as jets fly overhead at dusk" },
        { src: "/event-fleet-week-gallery-2.jpg", alt: "Black Cadillac Escalade arriving at a lively waterfront event at dusk" },
      ],
    },
  },
  {
    slug: "bottlerock",
    name: "BottleRock Napa Valley",
    category: "Music Festival",
    timeframe: "May",
    venue: "Napa Valley Expo",
    city: "Napa",
    dates: "May 22–24, 2026",
    location: "575 Third St, Napa",
    blurb:
      "Wine country's marquee music festival. Full-day chauffeured travel from the Bay to Napa, with room for the whole group and its gear.",
    about: [
      "BottleRock Napa Valley is wine country's marquee festival, blending music, food, and wine across five stages at the Napa Valley Expo over Memorial Day weekend. The 2026 edition features more than 80 performers.",
      "Napa is a long drive from the Bay and traffic peaks around the festival gates. A dedicated chauffeur handles the round trip so your group can relax, enjoy the wine country, and ride home without worrying about the drive.",
    ],
    highlightsLabel: "2026 headliners",
    highlights: [
      "Foo Fighters",
      "Backstreet Boys",
      "Lorde",
      "LCD Soundsystem",
      "Lil Wayne",
      "Zedd",
    ],
    faqs: [
      {
        q: "Do you drive from the Bay Area to Napa?",
        a: "Yes — full-day, round-trip service from anywhere in the Bay Area to the Napa Valley Expo and back.",
      },
      {
        q: "Can our chauffeur wait during the festival?",
        a: "We offer full-day and hourly options so your chauffeur is ready whenever you decide to head home.",
      },
      {
        q: "Is there room for a larger group?",
        a: "Our Sprinters and vans comfortably carry the whole party, with space for everyone's gear.",
      },
    ],
    heroImage: "/event-bottlerock-hero.jpg",
    gallery: {
      title: "Wine country, door to door",
      images: [
        { src: "/event-bottlerock-gallery-1.jpg", alt: "Black Cadillac Escalade at a festival entrance among palm trees at dusk" },
        { src: "/event-bottlerock-gallery-2.jpg", alt: "Black Cadillac Escalade leading classic cars along a country road at dusk" },
      ],
    },
  },
  {
    slug: "monterey-car-week",
    name: "Monterey Car Week",
    category: "Automotive",
    timeframe: "August",
    venue: "Monterey Peninsula",
    city: "Monterey",
    dates: "August 7–16, 2026",
    location: "Monterey & Pebble Beach, CA",
    blurb:
      "A week celebrating the world's finest automobiles. Chauffeured transport between events, auctions, and hotels across the peninsula.",
    about: [
      "Monterey Car Week is ten days celebrating the world's finest automobiles across the Monterey Peninsula — from vintage racing at WeatherTech Raceway Laguna Seca and The Quail to landmark auctions and the Pebble Beach Concours d'Elegance.",
      "Events are spread across the peninsula and parking is limited at every one. A chauffeur who knows the routes moves you seamlessly between shows, auctions, dinners, and your hotel — arriving in a car worthy of the occasion.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "Rolex Monterey Motorsports Reunion at Laguna Seca",
      "The Quail, A Motorsports Gathering",
      "Landmark collector-car auctions",
      "Pebble Beach Concours d'Elegance finale",
    ],
    faqs: [
      {
        q: "Can you cover events across the peninsula?",
        a: "Yes — we move you between Laguna Seca, Pebble Beach, Carmel, and Monterey venues throughout the week.",
      },
      {
        q: "Do you offer full-day service during Car Week?",
        a: "We do. A dedicated chauffeur and vehicle stay with you for the day, handling every stop and the parking that comes with it.",
      },
      {
        q: "Can you meet us at the airport?",
        a: "We coordinate transfers from SFO, SJC, and Monterey Regional, timed to your arrival.",
      },
    ],
    heroImage: "/event-monterey-car-week-hero.jpg",
    gallery: {
      title: "Across the peninsula, in style",
      images: [
        { src: "/event-monterey-car-week-gallery-1.jpg", alt: "Black Cadillac Escalade arriving at a lively event among palm trees at dusk" },
        { src: "/event-monterey-car-week-gallery-2.jpg", alt: "Vintage red Maserati race car driving the fairway at the Pebble Beach Concours" },
      ],
    },
  },
  {
    slug: "pebble-beach-concours",
    name: "Pebble Beach Concours d'Elegance",
    category: "Automotive",
    timeframe: "August",
    venue: "Pebble Beach",
    city: "Pebble Beach",
    dates: "August 16, 2026 (75th Annual)",
    location: "18th Fairway, Pebble Beach, CA",
    blurb:
      "The pinnacle of Car Week. Elegant arrivals at the 18th fairway and seamless transfers throughout the Monterey Peninsula.",
    about: [
      "The Pebble Beach Concours d'Elegance is the pinnacle of Monterey Car Week — the world's most prestigious celebration of the automobile, staged on the 18th fairway of Pebble Beach Golf Links. The 2026 edition marks its 75th anniversary.",
      "An event this refined deserves an arrival to match. We handle the timed drop-offs, limited access, and peninsula-wide logistics so you step out at the fairway relaxed and on schedule.",
    ],
    highlightsLabel: "What to expect",
    highlights: [
      "The 75th anniversary of the Concours",
      "The world's finest classic automobiles",
      "Staged on the 18th fairway at Pebble Beach",
      "Grand finale of Monterey Car Week",
    ],
    faqs: [
      {
        q: "Can you arrange an arrival at the Concours?",
        a: "Yes — we handle the timed, limited-access drop-offs at Pebble Beach and coordinate your pickup for the day.",
      },
      {
        q: "Do you serve the rest of Car Week too?",
        a: "We do. Pair your Concours day with transport across the full week of Monterey events.",
      },
      {
        q: "What vehicles are available?",
        a: "Late-model luxury sedans, SUVs, and Sprinters — matched to your party and the occasion.",
      },
    ],
    heroImage: "/event-pebble-beach-concours-hero.jpg",
    gallery: {
      title: "A day on the peninsula",
      images: [
        { src: "/event-pebble-beach-concours-gallery-1.jpg", alt: "Guests admiring classic cars on the fairway at the Pebble Beach Concours by the coast" },
        { src: "/event-pebble-beach-concours-gallery-2.jpg", alt: "Classic and exotic cars gathered on a harborside plaza during Monterey Car Week" },
      ],
    },
  },
  {
    slug: "portola-festival",
    name: "Portola Festival",
    category: "Music Festival",
    timeframe: "September",
    venue: "Pier 80",
    city: "San Francisco",
    dates: "September 26–27, 2026",
    location: "Pier 80, San Francisco",
    blurb:
      "Electronic and indie music on the waterfront. Easy group drop-offs and late-night pickups without the rideshare wait.",
    about: [
      "Portola is San Francisco's electronic and indie music festival, staged across the warehouses and outdoor spaces of Pier 80 each fall. The 21-and-over event has quickly become a highlight of the city's music calendar.",
      "Pier 80 sits in an industrial pocket of the waterfront where rideshares are slow and parking is scarce. We drop your group at the gates and wait for the late-night finish, so the after-party is the only thing you plan around.",
    ],
    highlightsLabel: "2026 headliners",
    highlights: [
      "Swedish House Mafia",
      "Tiësto",
      "Robyn",
      "Tove Lo",
      "Zara Larsson",
      "Soulwax",
    ],
    faqs: [
      {
        q: "Is Pier 80 easy to reach by car?",
        a: "It's in an industrial stretch of the waterfront where rideshares are slow — a dedicated chauffeur makes drop-off and pickup effortless.",
      },
      {
        q: "Can you pick us up after the last set?",
        a: "Yes. Your chauffeur is on standby for the late-night finish, so there's no rideshare wait at the pier.",
      },
      {
        q: "Do you accommodate groups?",
        a: "From sedans to Sprinters, we size the ride to your whole party.",
      },
    ],
    heroImage: "/event-portola-festival-hero.jpg",
    gallery: {
      title: "Straight to the pier",
      images: [
        { src: "/event-portola-festival-gallery-1.jpg", alt: "Festival-goer smiling in the crowd under stage lights at dusk" },
        { src: "/event-portola-festival-gallery-2.jpg", alt: "View of the Golden Gate Bridge from inside a chauffeured vehicle" },
      ],
    },
  },
];

export function getEvent(slug: string): SignatureEvent | null {
  return SIGNATURE_EVENTS.find((e) => e.slug === slug) ?? null;
}

export const EVENT_SLUGS = SIGNATURE_EVENTS.map((e) => e.slug);
