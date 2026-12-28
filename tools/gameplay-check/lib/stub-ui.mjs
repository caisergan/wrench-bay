// Stand-in for src/ui/index.js in Node: every call is accepted; toasts and pay docks are kept so a check can read them.
import { fmt } from '../../../src/ui/format.js';

/** Answers every property and every call with itself: enough for label(), pointer(), chip() handles. */
const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any),
  set: () => true, apply: () => any,
});
export const log = { toasts: [], sfx: {} };
const own = {
  fmt, log,
  toast: (t) => { log.toasts.push(t); },
  sfx: (n) => { log.sfx[n] = (log.sfx[n] || 0) + 1; },
  anyModalOpen: () => false,
  showGarageComplete() {}, showFerry: undefined,
};
export const ui = new Proxy(own, { get: (t, k) => (k in t ? t[k] : any) });
export function initUI() {}
