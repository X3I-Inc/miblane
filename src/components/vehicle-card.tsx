import Image from "next/image";
import Link from "next/link";
import { Briefcase, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CHAUFFEUR_CLASS_LABELS } from "@/lib/constants";

export interface VehicleCardData {
  id: string;
  slug: string;
  name: string;
  vehicleClass: string;
  description: string;
  imageUrl: string;
  passengers: number;
  luggage: number;
  amenities: string[];
  hourlyRate: number;
  minHours: number;
}

export function VehicleCard({ vehicle }: { vehicle: VehicleCardData }) {
  return (
    <div className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-xl">
      <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
        <Image
          src={vehicle.imageUrl}
          alt={vehicle.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <Badge variant="gold" className="absolute left-4 top-4">
          {CHAUFFEUR_CLASS_LABELS[vehicle.vehicleClass] ?? vehicle.vehicleClass}
        </Badge>
      </div>
      <div className="space-y-4 p-6">
        <div>
          <h3 className="font-serif text-xl font-semibold">{vehicle.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {vehicle.description}
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-gold" /> {vehicle.passengers} pax
          </span>
          <span className="flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-gold" /> {vehicle.luggage} bags
          </span>
        </div>

        {vehicle.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {vehicle.amenities.slice(0, 4).map((a) => (
              <span
                key={a}
                className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground"
              >
                {a}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-4">
          <span className="text-xs text-muted-foreground">
            Instant fixed quote at booking
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href="/#book">Reserve</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
