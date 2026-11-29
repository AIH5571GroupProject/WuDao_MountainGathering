const clamp = (n: number) => Math.max(0, Math.min(1, n));
const quad = (n: number) => n < .5 ? 2 * n * n : 1 - (-2 * n + 2) ** 2 / 2;
const cubic = (n: number) => n < .5 ? 4 * n ** 3 : 1 - (-2 * n + 2) ** 3 / 2;
/** One cycle: deliberate preparation, explosive release, readable apex, recovery. */
export function martialBeat(time: number, period = 3.6, delay = 0) {
  const phase = ((Math.max(0, time - delay) % period) / period);
  const stage = phase < .28 ? 'prepare' : phase < .40 ? 'strike' : phase < .55 ? 'hold' : 'recover';
  const load = stage === 'prepare' ? quad(phase / .28) : stage === 'strike' ? 1 - clamp((phase - .28) / .12) : 0;
  const extension = stage === 'prepare' ? -.15 * load : stage === 'strike' ? 1 - 2 ** (-10 * clamp((phase - .28) / .12)) : stage === 'hold' ? 1 : 1 - cubic((phase - .55) / .45);
  return { phase, stage, load, extension, burst: stage === 'strike', apex: stage === 'hold' };
}
