import type { RecipeStep } from "./types";

const UNIT = String.raw`sat\s+vremena|hours?|hrs?|sati|sata|sat|minutes?|minuta|mins?|min`;

/** Number (or range) immediately beside a time unit. */
const PAIR =
  `(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*(\\d+(?:[.,]\\d+)?))?\\s*(${UNIT})\\b` +
  `|\\b(${UNIT})\\s*(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*(\\d+(?:[.,]\\d+)?))?`;

function parseAmount(raw: string | undefined): number | null {
  if (!raw) return null;
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function pickAmount(first: string | undefined, second: string | undefined): number | null {
  return parseAmount(second) ?? parseAmount(first);
}

function unitToMinutes(unit: string, amount: number): number {
  const key = unit.toLowerCase().replace(/\s+/g, " ").trim();
  if (
    key === "sat vremena" ||
    key === "sat" ||
    key === "sata" ||
    key === "sati" ||
    key.startsWith("hour") ||
    key.startsWith("hr")
  ) {
    return amount * 60;
  }
  return amount;
}

/** Parse cook/chill/prep duration from step text. Units without a number are ignored. */
export function parseStepTimerMinutes(text: string): number | undefined {
  const source = text.trim();
  if (!source) return undefined;

  const pairRe = new RegExp(PAIR, "gi");
  let total = 0;
  let found = false;
  let match: RegExpExecArray | null;
  while ((match = pairRe.exec(source))) {
    const amount = match[4]
      ? pickAmount(match[5], match[6])
      : pickAmount(match[1], match[2]);
    const unit = match[4] ?? match[3];
    if (amount == null || !unit) continue;
    total += unitToMinutes(unit, amount);
    found = true;
  }

  if (!found) return undefined;
  const minutes = Math.round(total);
  return minutes > 0 ? minutes : undefined;
}

export function instructionText(step: RecipeStep | string): string {
  return typeof step === "string" ? step : step.text;
}

/** Active timer in minutes: explicit value, else auto-detected. `null` means cleared. */
export function resolvedTimerMinutes(step: RecipeStep | string): number | undefined {
  if (typeof step === "string") return parseStepTimerMinutes(step);
  if (step.timerMinutes === null) return undefined;
  if (typeof step.timerMinutes === "number" && step.timerMinutes > 0) {
    return Math.round(step.timerMinutes);
  }
  return parseStepTimerMinutes(step.text);
}

export function splitTimerMinutes(total: number): { hours: number; minutes: number } {
  const safe = Math.max(0, Math.round(total));
  return { hours: Math.floor(safe / 60), minutes: safe % 60 };
}

export function combineTimerMinutes(hours: number, minutes: number): number {
  const h = Math.max(0, Math.floor(hours) || 0);
  const m = Math.max(0, Math.floor(minutes) || 0);
  return h * 60 + m;
}

export function formatTimerDuration(totalMinutes: number): string {
  const { hours, minutes } = splitTimerMinutes(totalMinutes);
  if (hours > 0 && minutes > 0) return `${hours} h ${minutes} min`;
  if (hours > 0) return `${hours} h`;
  return `${minutes} min`;
}

export function formatTimerRemaining(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${mm}:${ss}`;
  return `${minutes}:${ss}`;
}

export function normalizeInstructions(value: unknown): RecipeStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") {
        const text = item.trim();
        return text ? { text } : null;
      }
      if (!item || typeof item !== "object") return null;
      const record = item as { text?: unknown; timerMinutes?: unknown };
      const text = typeof record.text === "string" ? record.text.trim() : "";
      if (!text) return null;
      const rawTimer = record.timerMinutes;
      if (rawTimer === null) return { text, timerMinutes: null };
      if (typeof rawTimer === "number" && Number.isFinite(rawTimer) && rawTimer > 0) {
        return { text, timerMinutes: Math.round(rawTimer) };
      }
      return { text };
    })
    .filter((item): item is RecipeStep => item != null);
}

export function playTimerDoneSound(context: AudioContext) {
  const now = context.currentTime;
  const tones = [
    { start: 0, freq: 880, dur: 0.18 },
    { start: 0.22, freq: 1174, dur: 0.28 },
    { start: 0.58, freq: 1318, dur: 0.4 },
  ];
  for (const tone of tones) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = tone.freq;
    gain.gain.setValueAtTime(0.0001, now + tone.start);
    gain.gain.exponentialRampToValueAtTime(0.12, now + tone.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.start + tone.dur);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now + tone.start);
    oscillator.stop(now + tone.start + tone.dur + 0.02);
  }
}

export function vibrateTimerDone() {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate([400, 120, 400, 120, 700]);
}
