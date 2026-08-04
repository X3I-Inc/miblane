import { Mail, MapPin, Phone } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { PageHero } from "@/components/site/page-hero";
import { ContactForm } from "@/components/contact-form";
import { env } from "@/lib/env";

export const metadata = {
  title: "Contact",
  description:
    "Reach MiB Lane for reservations, corporate accounts, and event transportation across the Bay Area.",
};

export default function ContactPage() {
  return (
    <>
      <Navbar phone={env.companyPhone} />
      <PageHero
        eyebrow="Contact"
        title="We're Here Around the Clock"
        description="Speak with our reservations team for bookings, corporate accounts, and large group or event transportation."
      />
      <main className="py-16">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-8">
            <div className="flex gap-4">
              <Phone className="h-5 w-5 text-gold" />
              <div>
                <div className="text-sm text-muted-foreground">Phone</div>
                <a href={`tel:${env.companyPhone.replace(/[^+\d]/g, "")}`} className="text-lg font-medium hover:text-gold">
                  {env.companyPhone}
                </a>
              </div>
            </div>
            <div className="flex gap-4">
              <Mail className="h-5 w-5 text-gold" />
              <div>
                <div className="text-sm text-muted-foreground">Email</div>
                <a href={`mailto:${env.companyEmail}`} className="text-lg font-medium hover:text-gold">
                  {env.companyEmail}
                </a>
              </div>
            </div>
            <div className="flex gap-4">
              <MapPin className="h-5 w-5 text-gold" />
              <div>
                <div className="text-sm text-muted-foreground">Office</div>
                <div className="text-lg font-medium">{env.companyAddress}</div>
              </div>
            </div>
            <div className="flex gap-4">
              <MapPin className="h-5 w-5 text-gold" />
              <div>
                <div className="text-sm text-muted-foreground">Service Area</div>
                <div className="text-lg font-medium">San Francisco Bay Area</div>
                <div className="text-sm text-muted-foreground">
                  SFO · OAK · SJC and all surrounding cities
                </div>
              </div>
            </div>

            <div className="rounded-xl border bg-secondary/40 p-6">
              <h3 className="font-serif text-lg font-semibold">Corporate Accounts</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Streamline executive travel with consolidated billing, priority
                dispatch, and a dedicated account manager. Check the corporate box
                and our team will be in touch.
              </p>
            </div>
          </div>

          <ContactForm />
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
