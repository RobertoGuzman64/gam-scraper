import { compare } from "../coverage/content-gaps-source.js";
import { percentile, type analyzeTechnicalRichness } from "./technical-richness.js";

export const TECHNICAL_BALANCE_REFERENCE = 12;

type RichnessCase = ReturnType<typeof analyzeTechnicalRichness>["cases"][number];
export type TechnicalKeyCounts = { readonly nonEmptyKeys: number; readonly technicalKeys: number };
type MeasuredCase = { readonly richness: RichnessCase; readonly keys: TechnicalKeyCounts };

const statistics = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const total = sorted.reduce((sum, value) => sum + value, 0);
  return { total, minimum: sorted[0] ?? null, maximum: sorted.at(-1) ?? null,
    mean: sorted.length ? total / sorted.length : null, p25: percentile(sorted, 0.25),
    p50: percentile(sorted, 0.5), p75: percentile(sorted, 0.75), p90: percentile(sorted, 0.9) };
};

const summarize = (items: readonly MeasuredCase[]) => {
  const concepts = items.map(({ richness }) => richness.interpretedConcepts);
  const histogram = new Map<number, number>();
  const bands = { zeroToFive: 0, sixToEleven: 0, twelveToSeventeen: 0, eighteenOrMore: 0 };
  let below = 0;
  let equal = 0;
  let deficit = 0;
  const essentials = { observed: 0, notObserved: 0, notEvaluable: 0, productsWithoutCriteria: 0 };
  const observations = { unresolved: 0, accreditedAliases: 0, possibleAliases: 0, conflictingAliases: 0 };
  for (const { richness: item } of items) {
    const count = item.interpretedConcepts;
    histogram.set(count, (histogram.get(count) ?? 0) + 1);
    if (count <= 5) bands.zeroToFive++;
    else if (count < TECHNICAL_BALANCE_REFERENCE) bands.sixToEleven++;
    else if (count <= 17) bands.twelveToSeventeen++;
    else bands.eighteenOrMore++;
    if (count < TECHNICAL_BALANCE_REFERENCE) {
      below++;
      deficit += TECHNICAL_BALANCE_REFERENCE - count;
    } else if (count === TECHNICAL_BALANCE_REFERENCE) equal++;
    if (!item.essentials.length) essentials.productsWithoutCriteria++;
    for (const field of item.essentials) {
      if (field.status === "observada") essentials.observed++;
      else if (field.status === "no_observada") essentials.notObserved++;
      else essentials.notEvaluable++;
    }
    observations.unresolved += item.unresolved.length;
    for (const alias of item.aliases) {
      if (alias.status === "acreditada") observations.accreditedAliases++;
      else if (alias.status === "posible") observations.possibleAliases++;
      else observations.conflictingAliases++;
    }
  }
  return { products: items.length, nonEmptyKeys: statistics(items.map(({ keys }) => keys.nonEmptyKeys)),
    technicalKeys: statistics(items.map(({ keys }) => keys.technicalKeys)), interpretedConcepts: statistics(concepts),
    histogram: [...histogram].sort(([a], [b]) => a - b).map(([count, products]) => ({ count, products })),
    bands, below, equal, above: items.length - below - equal, deficit, essentials, observations };
};

const groupBy = <K extends readonly (string | null)[]>(items: readonly MeasuredCase[], keyOf: (item: RichnessCase) => K) => {
  const groups = new Map<string, { key: K; items: MeasuredCase[] }>();
  for (const item of items) {
    const key = keyOf(item.richness);
    const identity = JSON.stringify(key);
    const group = groups.get(identity) ?? { key, items: [] };
    group.items.push(item);
    groups.set(identity, group);
  }
  return [...groups].sort(([a], [b]) => compare(a, b)).map(([, { key, items }]) => ({ key, ...summarize(items) }));
};

export const analyzeTechnicalBalance = (cases: readonly RichnessCase[], keyCounts: ReadonlyMap<string, TechnicalKeyCounts>) => {
  const items = cases.map((richness) => {
    const keys = keyCounts.get(JSON.stringify([richness.providerId, richness.reference, richness.url]));
    if (!keys) throw new Error(`Recuento técnico ausente para ${richness.identity}`);
    return { richness, keys };
  });
  return { reference: TECHNICAL_BALANCE_REFERENCE,
    note: "Referencia orientativa de planificación sobre conceptos interpretables, sin mínimo obligatorio ni límite de admisión. Déficit aritmético no acreditado. Las claves técnicas conservan la semántica histórica de densidad; los esenciales cuentan declaraciones, no carencias demostradas. Las observaciones cuentan campos no interpretables y grupos de alias, no conceptos adicionales. Cada cohorte describe únicamente su población evaluada.",
    totals: summarize(items),
    providers: groupBy(items, ({ providerId }) => [providerId] as const).map(({ key: [providerId], ...summary }) => ({ providerId, ...summary })),
    families: groupBy(items, ({ family, familyStatus }) => [family, familyStatus] as const)
      .map(({ key: [family, familyStatus], ...summary }) => ({ family, familyStatus, ...summary })),
    providerFamilies: groupBy(items, ({ providerId, family, familyStatus }) => [providerId, family, familyStatus] as const)
      .map(({ key: [providerId, family, familyStatus], ...summary }) => ({ providerId, family, familyStatus, ...summary })) };
};
