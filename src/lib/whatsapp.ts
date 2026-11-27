/** Central WhatsApp / phone configuration — RentacarDost RENT A CAR, Baku */

export const WA_NUMBER = "994508852785";
export const PHONE_TEL = "+994508852785";
export const PHONE_DISPLAY = "+994 50 885 27 85";

/** Build a wa.me deep link with a pre-filled message */
export function waHref(message: string): string {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
}
