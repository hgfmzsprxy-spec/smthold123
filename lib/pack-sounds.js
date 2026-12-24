/** Short synthesized sounds for the discount packs, so there are no audio files to load. */

const MUTED_KEY = "pack-sound-muted";
const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];

let context = null;

export function readMuted() {
  try {
    return window.localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveMuted(muted) {
  try {
    window.localStorage.setItem(MUTED_KEY, muted ? "1" : "0");
  } catch {
    // Ignore storage errors.
  }
}

function getContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext || readMuted()) return null;
  context ||= new AudioContext();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

export function playTear() {
  const audio = getContext();
  if (!audio) return;

  const start = audio.currentTime;
  const length = 0.42;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    const crackle = Math.random() < 0.06 ? 1 : 0.35;
    data[i] = (Math.random() * 2 - 1) * crackle;
  }

  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(1400, start);
  filter.frequency.exponentialRampToValueAtTime(5200, start + length);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.22, start + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start);
}

/** Rarer prizes get a longer run of notes; `rank` goes from 0 (common) to 3 (legendary). */
export function playReveal(rank = 0) {
  const audio = getContext();
  if (!audio) return;

  NOTES.slice(0, 3 + rank).forEach((frequency, index) => {
    const start = audio.currentTime + 0.08 + index * 0.085;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "triangle";
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.8);
  });
}
