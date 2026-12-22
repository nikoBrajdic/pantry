type AudioCtor = typeof AudioContext;

let sharedContext: AudioContext | null = null;
let silentUrl: string | null = null;
let alarmUrl: string | null = null;
let silentAudio: HTMLAudioElement | null = null;
let alarmAudio: HTMLAudioElement | null = null;
let keepAliveCount = 0;
let fallbackTimer: number | null = null;
let fallbackContext: AudioContext | null = null;

function audioContextCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  return (
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: AudioCtor }).webkitAudioContext ||
    null
  );
}

export function getTimerAudioContext(): AudioContext | null {
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  if (!sharedContext) sharedContext = new Ctor();
  return sharedContext;
}

function writeAscii(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

function wavUrl(samples: Float32Array, sampleRate: number): string {
  return URL.createObjectURL(new Blob([encodeWav(samples, sampleRate)], { type: "audio/wav" }));
}

/** Near-silent loop so mobile browsers keep media playback allowed after the start tap. */
function keepAliveSamples(): Float32Array {
  const sampleRate = 8000;
  const samples = new Float32Array(sampleRate);
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.sin((2 * Math.PI * 40 * i) / sampleRate) * 0.004;
  }
  return samples;
}

function alarmSamples(): Float32Array {
  const sampleRate = 22050;
  const duration = 2.4;
  const samples = new Float32Array(Math.floor(sampleRate * duration));
  const pattern = [
    { start: 0, dur: 0.18, freq: 880 },
    { start: 0.22, dur: 0.18, freq: 1174 },
    { start: 0.44, dur: 0.22, freq: 1318 },
    { start: 0.8, dur: 0.18, freq: 880 },
    { start: 1.02, dur: 0.18, freq: 1174 },
    { start: 1.24, dur: 0.28, freq: 1568 },
    { start: 1.7, dur: 0.18, freq: 880 },
    { start: 1.92, dur: 0.18, freq: 1174 },
    { start: 2.14, dur: 0.22, freq: 1318 },
  ];
  for (const tone of pattern) {
    const start = Math.floor(tone.start * sampleRate);
    const end = Math.min(samples.length, Math.floor((tone.start + tone.dur) * sampleRate));
    for (let i = start; i < end; i += 1) {
      const t = (i - start) / sampleRate;
      const env = Math.min(1, t / 0.01) * Math.min(1, (tone.dur - t) / 0.03);
      const wave = Math.sin((2 * Math.PI * tone.freq * i) / sampleRate);
      samples[i] = (samples[i] ?? 0) + wave * env * 0.7;
    }
  }
  return samples;
}

function ensureAudioElements() {
  if (typeof Audio === "undefined") return;
  if (!silentUrl) silentUrl = wavUrl(keepAliveSamples(), 8000);
  if (!alarmUrl) alarmUrl = wavUrl(alarmSamples(), 22050);
  if (!silentAudio) {
    silentAudio = new Audio(silentUrl);
    silentAudio.loop = true;
    silentAudio.preload = "auto";
    silentAudio.setAttribute("playsinline", "true");
  }
  if (!alarmAudio) {
    alarmAudio = new Audio(alarmUrl);
    alarmAudio.loop = true;
    alarmAudio.preload = "auto";
    alarmAudio.volume = 1;
    alarmAudio.setAttribute("playsinline", "true");
  }
}

function unlockElement(element: HTMLAudioElement) {
  const previousMuted = element.muted;
  element.muted = true;
  const play = element.play();
  void play
    ?.then(() => {
      if (element === silentAudio && keepAliveCount > 0) {
        element.muted = false;
        element.volume = 0.02;
        return;
      }
      element.pause();
      element.currentTime = 0;
      element.muted = previousMuted;
    })
    .catch(() => {
      element.muted = previousMuted;
    });
}

/** Call from the clock tap so later alarm playback is allowed. */
export function unlockTimerPlayback() {
  const context = getTimerAudioContext();
  if (context && context.state !== "running") {
    void context.resume();
  }
  ensureAudioElements();
  if (silentAudio) unlockElement(silentAudio);
  if (alarmAudio) unlockElement(alarmAudio);
}

export function retainTimerPlayback() {
  ensureAudioElements();
  keepAliveCount += 1;
  if (!silentAudio) return;
  silentAudio.muted = false;
  silentAudio.volume = 0.02;
  void silentAudio.play().catch(() => {
    /* Keep-alive is best-effort; the alarm still tries HTML audio and Web Audio. */
  });
}

export function releaseTimerPlayback() {
  keepAliveCount = Math.max(0, keepAliveCount - 1);
  if (keepAliveCount === 0 && silentAudio) {
    silentAudio.pause();
    silentAudio.currentTime = 0;
  }
}

function playWebAudioAlarm() {
  const context = getTimerAudioContext();
  if (!context) return;
  fallbackContext = context;
  const beep = () => {
    if (!fallbackContext) return;
    const now = fallbackContext.currentTime;
    const tones = [880, 1174, 1318];
    tones.forEach((freq, index) => {
      const oscillator = fallbackContext!.createOscillator();
      const gain = fallbackContext!.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = freq;
      const start = now + index * 0.22;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.28, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      oscillator.connect(gain);
      gain.connect(fallbackContext!.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.2);
    });
  };
  void context.resume().then(() => {
    beep();
    if (fallbackTimer != null) window.clearInterval(fallbackTimer);
    fallbackTimer = window.setInterval(beep, 900);
  });
}

function stopWebAudioAlarm() {
  if (fallbackTimer != null) {
    window.clearInterval(fallbackTimer);
    fallbackTimer = null;
  }
  fallbackContext = null;
}

export function playTimerAlarm() {
  ensureAudioElements();
  stopWebAudioAlarm();
  if (alarmAudio) {
    alarmAudio.loop = true;
    alarmAudio.muted = false;
    alarmAudio.volume = 1;
    alarmAudio.currentTime = 0;
    void alarmAudio.play().catch(() => {
      playWebAudioAlarm();
    });
    return;
  }
  playWebAudioAlarm();
}

export function stopTimerAlarm() {
  stopWebAudioAlarm();
  if (!alarmAudio) return;
  alarmAudio.pause();
  alarmAudio.currentTime = 0;
}
