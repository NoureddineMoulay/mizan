// Nutrition model ported from the Excel tracker (Mifflin-St Jeor + day-type expenditure).
export const UNITS = {
  g: { type: "mass", f: 1 }, kg: { type: "mass", f: 1000 },
  ml: { type: "vol", f: 1 }, L: { type: "vol", f: 1000 }, tbsp: { type: "vol", f: 15 }, tsp: { type: "vol", f: 5 }, cup: { type: "vol", f: 240 },
  piece: { type: "piece", f: 1 },
};
export const UNIT_LIST = ["g", "kg", "ml", "L", "tbsp", "tsp", "cup", "piece"];

export function toGrams(food, qty, unit) {
  const u = UNITS[unit]; const q = Number(qty);
  if (!u || !isFinite(q) || q <= 0) return null;
  if (u.type === "mass") return q * u.f;
  if (u.type === "vol") return q * u.f * (food.dens > 0 ? food.dens : 1);
  return food.piece > 0 ? q * food.piece : null;
}
export function nutrients(food, grams) {
  const k = grams / 100;
  return { kcal: food.kcal * k, p: food.p * k, f: food.f * k, c: food.c * k, fi: food.fi * k };
}
export function bmr(s) {
  return 10 * s.weight + 6.25 * s.height - 5 * s.age + (s.sex === "male" ? 5 : -161);
}
export function targets(s, type) {
  const tdee = bmr(s) * s.baseFactor + Math.max(0, type.steps - s.baseSteps) * s.kcalPerStep + type.cardio * s.cardioKcal + type.rope * s.ropeKcal + type.other;
  const kcal = tdee * (1 - s.deficit);
  const p = s.weight * s.protGkg, f = s.weight * s.fatGkg;
  const c = Math.max(s.minCarb, (kcal - 4 * p - 9 * f) / 4);
  return { tdee, kcal, p, f, c, fi: kcal / 1000 * s.fiberPer1000 };
}
export const KINDS = { kcal: "target", p: "min", f: "target", c: "target", fi: "min" };
export function status(kind, val, target, tol, any) {
  if (!any || !target) return "none";
  if (val < target * (1 - tol)) return "below";
  if (val <= target * (1 + tol)) return "met";
  return kind === "min" ? "above" : "over";
}
export const pad = (n) => String(n).padStart(2, "0");
export function dstr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function parse(ds) { const [y, m, d] = ds.split("-").map(Number); return new Date(y, m - 1, d); }
export function addDays(ds, n) { const d = parse(ds); d.setDate(d.getDate() + n); return dstr(d); }
export function wdIndex(ds) { return (parse(ds).getDay() + 6) % 7; }
export function typeFor(S, ds) {
  const id = (S.days[ds] && S.days[ds].typeId) || S.schedule[wdIndex(ds)];
  return S.dayTypes.find((t) => t.id === id) || S.dayTypes[0];
}
export function totals(S, ds) {
  const t = { kcal: 0, p: 0, f: 0, c: 0, fi: 0, n: 0 };
  for (const e of S.logs[ds] || []) { t.kcal += e.kcal; t.p += e.p; t.f += e.f; t.c += e.c; t.fi += e.fi; t.n++; }
  return t;
}
export function mealTotals(S, ds, meal) {
  let k = 0; for (const e of S.logs[ds] || []) if (e.meal === meal) k += e.kcal; return k;
}
// Weekly schedule summary (same as the Excel Settings sheet)
export function weekStats(S) {
  let td = 0, tg = 0;
  for (let i = 0; i < 7; i++) {
    const t = S.dayTypes.find((x) => x.id === S.schedule[i]) || S.dayTypes[0];
    const r = targets(S.settings, t); td += r.tdee; tg += r.kcal;
  }
  const avgT = td / 7, avgK = tg / 7, def = avgT - avgK;
  const perWeek = def * 7 / S.settings.kcalPerKg;
  return { avgT, avgK, def, perWeek, pct: perWeek / S.settings.weight };
}
// Estimated burn for a logged day (planned expenditure adjusted by actual steps)
export function actualTdee(S, ds) {
  const type = typeFor(S, ds), tg = targets(S.settings, type);
  const st = S.days[ds] && S.days[ds].steps;
  return tg.tdee + (Number.isFinite(st) ? (st - type.steps) * S.settings.kcalPerStep : 0);
}
