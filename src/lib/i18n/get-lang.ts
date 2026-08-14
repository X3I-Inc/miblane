import "server-only";
import { cookies } from "next/headers";
import { dictionaries, type Lang, type Dict } from "./dictionary";

export const LANG_COOKIE = "admin_lang";

export async function getLang(): Promise<Lang> {
  const jar = await cookies();
  const v = jar.get(LANG_COOKIE)?.value;
  return v === "tr" ? "tr" : "en";
}

export async function getDict(): Promise<Dict> {
  return dictionaries[await getLang()];
}
