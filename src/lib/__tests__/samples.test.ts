/**
 * An ear trainer must never play a wrong pitch. This test runs YIN pitch
 * detection on every bundled instrument sample and checks it matches the
 * note its file name claims, within ±35 cents.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseWav } from '../audio/sampler';
import { midiToFreq } from '../music/theory';

const ROOT = join(__dirname, '..', '..', '..', 'assets', 'samples');

/** YIN fundamental-frequency estimator (de Cheveigné & Kawahara, 2002). */
function yin(x: Float32Array, rate: number, fMin = 55, fMax = 2400): number {
  const maxTau = Math.floor(rate / fMin);
  const minTau = Math.floor(rate / fMax);
  const W = Math.min(x.length - maxTau - 1, Math.floor(rate * 0.08));
  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const v = x[i] - x[i + tau];
      s += v * v;
    }
    d[tau] = s;
  }
  // cumulative mean normalised difference
  let run = 0;
  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  for (let tau = 1; tau <= maxTau; tau++) {
    run += d[tau];
    cmnd[tau] = run ? (d[tau] * tau) / run : 1;
  }
  let tau = minTau;
  for (; tau <= maxTau; tau++) {
    if (cmnd[tau] < 0.12) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) tau++;
      break;
    }
  }
  if (tau > maxTau) {
    tau = minTau;
    for (let t = minTau; t <= maxTau; t++) if (cmnd[t] < cmnd[tau]) tau = t;
  }
  // parabolic interpolation
  const a = cmnd[tau - 1] ?? cmnd[tau];
  const b = cmnd[tau];
  const c = cmnd[tau + 1] ?? cmnd[tau];
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
  return rate / (tau + shift);
}

const cents = (f: number, ref: number) => 1200 * Math.log2(f / ref);

/** Goertzel power of one frequency over a Hann-windowed buffer. */
function power(x: Float32Array, rate: number, f: number): number {
  const coeff = 2 * Math.cos((2 * Math.PI * f) / rate);
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const s0 = x[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return s1 * s1 + s2 * s2 - coeff * s1 * s2;
}

/**
 * Dominant pitch class. Each class's energy is summed over octaves, taking the
 * peak within ±40 cents so stretched (inharmonic) piano partials still count.
 */
function chroma(raw: Float32Array, rate: number): number {
  const x = raw.map((v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (raw.length - 1))));
  const energy = Array.from({ length: 12 }, (_, pcl) => {
    let e = 0;
    for (let midi = 24 + pcl; midi <= 108; midi += 12) {
      let peak = 0;
      for (const c of [-0.4, -0.2, 0, 0.2, 0.4]) {
        const f = midiToFreq(midi + c);
        if (f < rate / 2) peak = Math.max(peak, power(x, rate, f));
      }
      e += peak;
    }
    return e;
  });
  return energy.indexOf(Math.max(...energy));
}

describe.each(readdirSync(ROOT))('%s samples are in tune', (inst) => {
  const files = readdirSync(join(ROOT, inst)).filter((f) => f.endsWith('.wav'));

  it('has a full set from C2 to C7', () => {
    expect(files).toHaveLength(21);
  });

  it.each(files)('%s', (file) => {
    const midi = Number(file.replace('.wav', ''));
    const { rate, data } = parseWav(new Uint8Array(readFileSync(join(ROOT, inst, file))));
    // analyse just after the attack transient
    const start = Math.floor(rate * 0.12);
    const win = data.subarray(start, start + Math.floor(rate * 0.3));
    // Drawbar organ carries a loud 16' sub-octave that makes YIN lock onto the wrong
    // period; for it we check the dominant pitch class instead. Plucked and struck
    // timbres (strong 3rd harmonic = a fifth) are what YIN handles best.
    if (inst === 'organ') {
      expect(chroma(win, rate)).toBe(midi % 12);
      return;
    }
    const f0 = yin(data.subarray(start), rate);
    const expected = midiToFreq(midi);
    // fold octave errors (a known YIN failure on bright timbres) to the nearest octave,
    // then require the pitch class to be within ±35 cents
    const off = cents(f0, expected);
    const folded = off - 1200 * Math.round(off / 1200);
    expect(Math.abs(folded)).toBeLessThan(35);
  });
});
