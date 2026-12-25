// @ts-check
// One series as a run of tones: higher is higher, and left to right is time.

const LOW = 220;
const OCTAVES = 2;

/**
 * The pitch of a value in hertz, even steps by ear.
 *
 * @param {number} value
 * @param {[number, number]} range
 */
export function pitchOf(value, [low, high]) {
  const part = high > low ? (value - low) / (high - low) : 0.5;
  return LOW * 2 ** (Math.min(1, Math.max(0, part)) * OCTAVES);
}

/**
 * Play values one after another. A gap in the data is a gap in the sound.
 *
 * @param {ReadonlyArray<number>} values
 * @param {{ range: [number, number]; seconds?: number; onStep?: (index: number) => void; onEnd?: () => void }} options
 * @returns {() => void} Stops the sound.
 */
export function playValues(values, { range, seconds, onStep, onEnd }) {
  const audio = new AudioContext();
  const total = seconds ?? Math.min(8, Math.max(1.5, values.length * 0.25));
  const step = total / values.length;
  const start = audio.currentTime + 0.05;
  const gain = audio.createGain();
  gain.gain.value = 0;
  const pan = audio.createStereoPanner();
  const tone = audio.createOscillator();
  tone.connect(gain).connect(pan).connect(audio.destination);
  values.forEach((value, i) => {
    const at = start + i * step;
    // Ramps, since a jump in loudness clicks.
    if (Number.isFinite(value)) {
      tone.frequency.setValueAtTime(pitchOf(value, range), at);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.15, at + step * 0.15);
      gain.gain.setValueAtTime(0.15, at + step * 0.7);
      gain.gain.linearRampToValueAtTime(0, at + step * 0.95);
    }
    pan.pan.setValueAtTime(
      values.length > 1 ? (i / (values.length - 1)) * 1.6 - 0.8 : 0,
      at,
    );
  });
  tone.start(start);
  tone.stop(start + total);

  let frame = 0;
  let last = -1;
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    audio.close();
    onEnd?.();
  }
  function follow() {
    const index = Math.floor((audio.currentTime - start) / step);
    if (index >= values.length) return finish();
    if (index !== last && index >= 0) {
      last = index;
      onStep?.(index);
    }
    frame = requestAnimationFrame(follow);
  }
  follow();
  return finish;
}
