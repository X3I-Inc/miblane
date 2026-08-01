"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/** Which hero pill is active (Chauffeur / Airport / Charter Bus) — shared
 * between HeroBooking and the sections below it (fleet carousel vs. bus
 * showcase) so picking "Charter Bus" swaps what you see on scroll. */
export type ServiceCategory = "CHAUFFEUR" | "AIRPORT" | "CHARTER_BUS";

interface Ctx {
  category: ServiceCategory;
  setCategory: (c: ServiceCategory) => void;
}

const ServiceCategoryContext = createContext<Ctx | null>(null);

export function ServiceCategoryProvider({
  initial = "CHAUFFEUR",
  children,
}: {
  initial?: ServiceCategory;
  children: ReactNode;
}) {
  const [category, setCategory] = useState<ServiceCategory>(initial);
  return (
    <ServiceCategoryContext.Provider value={{ category, setCategory }}>
      {children}
    </ServiceCategoryContext.Provider>
  );
}

export function useServiceCategory() {
  const ctx = useContext(ServiceCategoryContext);
  if (!ctx) throw new Error("useServiceCategory must be used within ServiceCategoryProvider");
  return ctx;
}
