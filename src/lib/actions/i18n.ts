"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LANG_COOKIE } from "@/lib/i18n/get-lang";
import type { Lang } from "@/lib/i18n/dictionary";

export async function setLanguageAction(lang: Lang) {
  const jar = await cookies();
  jar.set(LANG_COOKIE, lang, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/admin", "layout");
}
