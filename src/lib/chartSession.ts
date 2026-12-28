import type { BirthInput, RelationType } from './astroEngine';
import type { Lang } from './i18n';

type Engine = typeof import('./astroEngine');
let ready: Engine | undefined;
let pending: Promise<Engine> | undefined;

// React.use and the history handlers must share a stable promise.
export function loadEngine() {
  return pending ??= import('./astroEngine').then(module => (ready = module));
}

// A speculative request must not poison a later submission if the network drops.
export function warmEngine() {
  const request = loadEngine();
  void request.catch(() => {
    if (pending === request) pending = undefined;
  });
}

export function loadedEngine() {
  return ready;
}

// Inputs are replaced on edit. Keep the preview and saved summary on the
// same calculation, without retaining a history of personal details.
export function chartSession(lang: Lang) {
  const singles = new WeakMap<BirthInput, ReturnType<Engine['computeDualChart']>>();
  let pair: { a: BirthInput; b: BirthInput; relation: RelationType;
    result: ReturnType<Engine['computeCompatibility']> } | undefined;
  function single(engine: Engine, input: BirthInput) {
    const cached = singles.get(input);
    if (cached) return cached;
    const chart = engine.computeDualChart(input, lang);
    singles.set(input, chart);
    return chart;
  }
  return {
    single,
    compatibility(engine: Engine, a: BirthInput, b: BirthInput, relation: RelationType) {
      if (pair && pair.a === a && pair.b === b && pair.relation === relation) return pair.result;
      const result = engine.compareCharts(single(engine, a), single(engine, b), relation, lang);
      pair = { a, b, relation, result };
      return result;
    },
  };
}
