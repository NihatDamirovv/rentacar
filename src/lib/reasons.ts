/* Shared admin cancel-reason presets (Azerbaijani — the admin
   console language). These exact strings are stored on the
   reservation as cancelReason when the admin picks a preset in the
   cancel dialog. The customer-facing UI matches them at RENDER time
   and swaps in the notification language (AZ/EN/RU/UR) via
   t.notify.reason1 / t.notify.reason2 — so a Russian customer sees
   the Russian wording while the admin keeps seeing the Azerbaijani
   one. Custom free-text reasons pass through unchanged. */

export const CANCEL_PRESET_1 =
  "Nömrə ilə əlaqə saxlanıla bilmədi.";

export const CANCEL_PRESET_2 =
  "Maşın hal-hazırda müştəridədir — status vaxtında güncəllənməyib. Üzrlü sayın.";

/** Map a stored cancelReason to the customer's language when it is
 *  one of the standard presets; free text passes through as-is. */
export function localizeReason(
  reason: string | null,
  preset1: string,
  preset2: string,
): string | null {
  if (!reason) return null;
  if (reason === CANCEL_PRESET_1) return preset1;
  if (reason === CANCEL_PRESET_2) return preset2;
  return reason;
}
