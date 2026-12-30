import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 44100;
const FADE_SEC = 0.012;
const VOLUME = 0.85;

const SOUNDS = {
  countdown: [[880, 0.12]],
  start: [[1320, 0.45]],
  warning: [[990, 0.14], [0, 0.08], [990, 0.14]],
  rest: [[880, 0.18], [587, 0.32]],
  finish: [[660, 0.14], [880, 0.14], [1100, 0.14], [1320, 0.4]],
  switch: [[988, 0.12], [1319, 0.22]],
  'side-switch': [[740, 0.09], [0, 0.06], [740, 0.09], [0, 0.06], [740, 0.09]],
};

function tone(frequency, seconds) {
  const total = Math.round(seconds * RATE);
  const fade = Math.round(FADE_SEC * RATE);
  return Array.from({ length: total }, (_, index) => {
    if (frequency === 0) return 0;
    const envelope = Math.min(1, index / fade, (total - index) / fade);
    const phase = (2 * Math.PI * frequency * index) / RATE;
    return (0.8 * Math.sin(phase) + 0.2 * Math.sin(2 * phase)) * envelope * VOLUME;
  });
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => data.writeInt16LE(Math.round(sample * 32767), index * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const target = new URL('../assets/sounds/', import.meta.url);
mkdirSync(target, { recursive: true });
for (const [name, notes] of Object.entries(SOUNDS)) {
  writeFileSync(new URL(`${name}.wav`, target), wav(notes.flatMap(([hz, sec]) => tone(hz, sec))));
}
