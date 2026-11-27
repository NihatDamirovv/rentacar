/* ============================================================
   ADMIN NOTIFICATION SOUNDS — Web Audio API.
   No audio files needed (works offline, every browser/platform);
   two distinct chimes:
     • reservation  — rising two-tone "ding-dong"
     • wheelWin     — celebratory four-note arpeggio
   Browsers require a user gesture before audio can play: the
   AudioContext is created lazily and resumed on the first call;
   the admin SETTINGS "test" buttons double as the unlock gesture.
   ============================================================ */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  /* autoplay policy — resume() is a no-op once running */
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Unlock audio on a user gesture (call from any click handler). */
export function unlockAdminAudio(): void {
  getCtx();
}

function tone(freq: number, start: number, dur: number, peak = 0.18) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  /* sharp attack, exponential release — reads as a clean "ping" */
  gain.gain.setValueAtTime(0.0001, c.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(peak, c.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.05);
}

/** New reservation arrived — two-tone rising chime (E5 → B5). */
export function playReservationChime(): void {
  tone(659.25, 0, 0.22);
  tone(987.77, 0.16, 0.34);
}

/** A customer actually WON on the wheel — celebratory arpeggio. */
export function playWheelWinFanfare(): void {
  tone(523.25, 0, 0.18, 0.16);
  tone(659.25, 0.12, 0.18, 0.16);
  tone(783.99, 0.24, 0.18, 0.16);
  tone(1046.5, 0.36, 0.5, 0.2);
}

/* ---------- settings persistence (per admin browser) ---------- */

const SETTINGS_KEY = "rentacardost-admin-sounds";

export interface SoundSettings {
  reservation: boolean;
  wheelWin: boolean;
}

export function loadSoundSettings(): SoundSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<SoundSettings>;
      return {
        reservation: d.reservation !== false,
        wheelWin: d.wheelWin !== false,
      };
    }
  } catch {
    /* private mode — defaults */
  }
  return { reservation: true, wheelWin: true };
}

export function saveSoundSettings(s: SoundSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
