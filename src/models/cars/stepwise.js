// The shape of a car or truck type takes 20 to 40 ms the first time (100 and more on a phone): a hitch when the first one of its kind rolls in. So it is worked out in steps,
// and whoever has time (game/warmup.js) does one now and then. Whoever needs it at once gets it at once: get() does what is left.
//   stepwise(make)   make(spec) = a generator that returns the kit; { get(spec) -> kit, step(spec) -> true when it is done }
export function stepwise(make) {
  const built = new Map(), jobs = new Map();
  const run = (spec, all) => {
    let job = jobs.get(spec.id), r; if (!job) jobs.set(spec.id, job = make(spec));
    do r = job.next(); while (all && !r.done);
    if (r.done) { built.set(spec.id, r.value); jobs.delete(spec.id); }
  };
  return {
    get(spec) { if (!built.has(spec.id)) run(spec, true); return built.get(spec.id); },
    step(spec) { if (!built.has(spec.id)) run(spec, false); return built.has(spec.id); },
  };
}
