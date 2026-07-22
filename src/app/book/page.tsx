import { Suspense } from "react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { BookFlow } from "@/components/booking/book-flow";
import { env } from "@/lib/env";

export const metadata = { title: "Complete Your Reservation" };
export const dynamic = "force-dynamic";

export default function BookPage() {
  return (
    <>
      <Navbar phone={env.companyPhone} />
      <main className="min-h-screen bg-secondary/30 pt-10 pb-20">
        <div className="container">
          <Suspense
            fallback={
              <div className="py-32 text-center text-muted-foreground">
                Preparing your quote…
              </div>
            }
          >
            <BookFlow />
          </Suspense>
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
