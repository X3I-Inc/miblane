import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const COOKIE_NAME = "miblane_admin";

async function isValid(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only guard /admin (excluding the login page + auth action)
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login" || pathname === "/admin/set-password") {
      return NextResponse.next();
    }

    const token = req.cookies.get(COOKIE_NAME)?.value;
    if (!(await isValid(token))) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Booking confirmation/invoice pages are looked up by a 6-character
  // reference with no other auth — rate-limit lookups per IP so the
  // ~1B-combination space can't be scanned to harvest real bookings'
  // customer info. Generous enough for a customer refreshing their own
  // confirmation repeatedly.
  if (pathname.startsWith("/booking/")) {
    const ip = getClientIp(req.headers);
    const rl = rateLimit(`booking-lookup:${ip}`, 30, 60_000);
    if (!rl.success) {
      return new NextResponse("Too many requests. Please slow down.", { status: 429 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/booking/:path*"],
};
