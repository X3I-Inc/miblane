import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gradient-obsidian px-4 text-center text-white">
      <div className="text-xs uppercase tracking-luxe text-gold">404</div>
      <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">
        This road doesn&apos;t exist
      </h1>
      <p className="mt-4 max-w-md text-white/60">
        The page you&apos;re looking for has moved or never existed. Let&apos;s get you back
        on route.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild variant="gold">
          <Link href="/">Return Home</Link>
        </Button>
        <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
          <Link href="/#book">Book a Ride</Link>
        </Button>
      </div>
    </div>
  );
}
