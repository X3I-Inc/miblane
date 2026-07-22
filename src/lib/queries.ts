import "server-only";
import { prisma } from "./prisma";
import { toNumber } from "./utils";

/** Serialize Decimal fields to numbers for client components. */
export async function getActiveVehicles() {
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return vehicles.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    vehicleClass: v.vehicleClass,
    description: v.description,
    imageUrl: v.imageUrl,
    gallery: v.gallery,
    passengers: v.passengers,
    luggage: v.luggage,
    amenities: v.amenities,
    hourlyRate: toNumber(v.hourlyRate),
    minHours: v.minHours,
    baseFare: toNumber(v.baseFare),
  }));
}

export async function getPopularRoutes() {
  const routes = await prisma.route.findMany({
    where: { isPopular: true },
    orderBy: { sortOrder: "asc" },
    take: 8,
  });
  return routes.map((r) => ({
    id: r.id,
    fromLabel: r.fromLabel,
    toLabel: r.toLabel,
    fromPlace: r.fromPlace,
    toPlace: r.toPlace,
    estMinutes: r.estMinutes,
    estMiles: r.estMiles,
    fromPrice: toNumber(r.fromPrice),
    imageUrl: r.imageUrl,
  }));
}

export async function getPublishedTestimonials() {
  return prisma.testimonial.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
    take: 9,
  });
}

export async function getPublishedFaqs() {
  return prisma.faq.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getUpcomingEvents(limit = 6) {
  return prisma.event.findMany({
    where: { status: "PUBLISHED", endDate: { gte: new Date() } },
    orderBy: [{ isHighlighted: "desc" }, { startDate: "asc" }],
    take: limit,
  });
}

export async function getEventById(id: string) {
  return prisma.event.findUnique({ where: { id } });
}
