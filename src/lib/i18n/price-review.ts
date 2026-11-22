/**
 * Fare warnings are saved on each booking in English, so they're translated
 * when shown. That also covers bookings saved before the translation existed.
 * A sentence without a match stays in English rather than being hidden.
 *
 * When adding or rewording a warning, add its sentence here.
 */
const MISMATCH =
  /Priced for ([\d.]+) mi, but the written addresses are ([\d.]+) mi apart\. Check the fare before confirming\./g;

const TURKISH: [RegExp, string][] = [
  [
    /Google couldn't find a written address, so the fare relies on map pins sent by the browser\. Check the trip before confirming\./g,
    "Google yazılı adreslerden birini bulamadı, bu yüzden ücret müşterinin tarayıcısından gelen harita konumlarına göre hesaplandı. Onaylamadan önce yolculuğu kontrol edin.",
  ],
  [
    /Google Maps was unavailable, so this fare is an unverified estimate\. Check the distance before confirming\./g,
    "Google Maps'e ulaşılamadı, bu yüzden bu ücret doğrulanmamış bir tahmindir. Onaylamadan önce mesafeyi kontrol edin.",
  ],
  [
    /The timezone may be wrong too, so confirm the time with the customer\./g,
    "Saat dilimi de yanlış olabilir, bu yüzden saati müşteriyle teyit edin.",
  ],
  [/\bThe pickup (?=was |couldn't be )/g, "Alış adresi "],
  [/\bThe drop-off (?=was |couldn't be )/g, "Bırakış adresi "],
  [
    /was looked up without Google Places, so it may lack the venue name and the airport fee may be wrong\. Check it before confirming\./g,
    "Google Places kullanılmadan bulundu, bu yüzden mekân adı eksik ve havalimanı ücreti yanlış olabilir. Onaylamadan önce kontrol edin.",
  ],
  [
    /was typed because suggestions weren't working, and Google chose the closest match\. Check it before confirming\./g,
    "öneriler çalışmadığı için elle yazıldı ve Google en yakın eşleşmeyi seçti. Onaylamadan önce kontrol edin.",
  ],
  [
    /was only partly matched by Google, so the distance may be wrong\. Check it before confirming\./g,
    "Google tarafından yalnızca kısmen eşleştirildi, bu yüzden mesafe yanlış olabilir. Onaylamadan önce kontrol edin.",
  ],
  [
    /couldn't be verified because Google Maps was down, and is shown as the customer wrote it\. Check it before confirming\./g,
    "Google Maps çalışmadığı için doğrulanamadı ve müşterinin yazdığı şekilde gösteriliyor. Onaylamadan önce kontrol edin.",
  ],
];

export function priceReviewInTurkish(text: string): string {
  // Turkish writes decimals with a comma.
  const withMismatch = text.replace(
    MISMATCH,
    (_, priced: string, actual: string) =>
      `Ücret ${priced.replace(".", ",")} mil üzerinden hesaplandı, ancak yazılı adresler arasındaki mesafe ${actual.replace(".", ",")} mil. Onaylamadan önce ücreti kontrol edin.`,
  );
  return TURKISH.reduce((out, [english, turkish]) => out.replace(english, turkish), withMismatch);
}
