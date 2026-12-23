import type { BirthInput, RelationType } from './astroEngine';
import type { Lang } from './i18n';

type Engine = typeof import('./astroEngine');
let pending: Promise<Engine> | undefined;

// React.use and the history handlers must share a stable promise.
export function loadEngine() {
  return pending ??= import('./astroEngine');
}

// Inputs are replaced on edit. Keep the preview and saved summary on the
// same calculation, without retaining a history of personal details.
export function chartSession(lang: Lang) {
  const singles = new WeakMap<BirthInput, ReturnType<Engine['computeDualChart']>>();
  let pair: { a: BirthInput; b: BirthInput; relation: RelationType;
    result: ReturnType<Engine['computeCompatibility']> } | undefined;
  return {
    single(engine: Engine, input: BirthInput) {
      const cached = singles.get(input);
      if (cached) return cached;
      const chart = engine.computeDualChart(input, lang);
      singles.set(input, chart);
      return chart;
    },
    compatibility(engine: Engine, a: BirthInput, b: BirthInput, relation: RelationType) {
      if (pair && pair.a === a && pair.b === b && pair.relation === relation) return pair.result;
      const result = engine.computeCompatibility(a, b, relation, lang);
      pair = { a, b, relation, result };
      return result;
    },
  };
}
