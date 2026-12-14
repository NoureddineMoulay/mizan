import { FOODS } from "../data/foods.js";
const KEY = "mizan.v1";
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const DEFAULT = () => ({
  v: 1,
  settings: { lang: "ar", sex: "male", age: 30, weight: 72, height: 172, baseFactor: 1.2, baseSteps: 4000, kcalPerStep: 0.04, cardioKcal: 7.5, ropeKcal: 11,
    deficit: 0.15, protGkg: 2.0, fatGkg: 0.8, minCarb: 100, fiberPer1000: 14, tol: 0.05, kcalPerKg: 7700 },
  dayTypes: [
    { id: "res_walk", key: "t_res_walk", en: "Resistance + walking", ar: "مقاومة + مشي", steps: 10500, cardio: 0, rope: 0, other: 250 },
    { id: "res_rope", key: "t_res_rope", en: "Resistance + jump rope", ar: "مقاومة + حبل", steps: 4000, cardio: 0, rope: 25, other: 250 },
    { id: "str_rope", key: "t_str_rope", en: "Stretching + jump rope", ar: "إطالة + حبل", steps: 4000, cardio: 0, rope: 25, other: 30 },
    { id: "cardio_walk", key: "t_cardio_walk", en: "Cardio + walking", ar: "كارديو + مشي", steps: 10500, cardio: 20, rope: 0, other: 30 },
    { id: "walk", key: "t_walk", en: "Walking only", ar: "مشي فقط", steps: 10500, cardio: 0, rope: 0, other: 0 },
  ],
  schedule: ["res_walk", "res_rope", "str_rope", "res_rope", "res_walk", "cardio_walk", "walk"],
  logs: {}, days: {}, customFoods: [], overrides: {}, lastUse: {}, recents: [],
});

export let S = DEFAULT();
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); S = merge(DEFAULT(), d); }
  } catch (e) { S = DEFAULT(); }
  buildFoods();
  return S;
}
function merge(base, d) {
  const out = Object.assign(base, d);
  out.settings = Object.assign(DEFAULT().settings, d.settings || {});
  return out;
}
let timer = null;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }, 150);
}
export function flush() { clearTimeout(timer); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
}
export function replaceAll(data) { S = merge(DEFAULT(), data); buildFoods(); save(); }
export function resetAll() { S = DEFAULT(); buildFoods(); try { localStorage.removeItem(KEY); } catch (e) {} }

// ---- foods
export let FOOD_LIST = []; export let FOOD_MAP = new Map();
function norm(r, custom) {
  return { id: r.id, cat: r.cat, en: r.en, ar: r.ar, state: r.state, kcal: +r.kcal, p: +r.p, f: +r.f, c: +r.c, fi: +r.fi, piece: +r.piece || 0, dens: +r.dens || 0,
    src: r.src || "Reference", noteEn: r.noteEn || "", noteAr: r.noteAr || "", custom: !!custom };
}
export function buildFoods() {
  const list = [];
  for (const r of FOODS) {
    const [cat, en, ar, state, kcal, p, f, c, fi, piece, dens, src, noteEn, noteAr] = r;
    const id = slug(en);
    const base = norm({ id, cat, en, ar, state, kcal, p, f, c, fi, piece, dens, src, noteEn, noteAr });
    const ov = S.overrides[id];
    const food = ov ? Object.assign(base, ov, { id }) : base;
    food.modified = !!ov; food.base = base;
    list.push(food);
  }
  for (const c of S.customFoods) list.push(norm(c, true));
  FOOD_LIST = list; FOOD_MAP = new Map(list.map((f) => [f.id, f]));
}
export function saveFood(food, editingId) {
  let rid = editingId;
  if (editingId && FOOD_MAP.has(editingId) && !FOOD_MAP.get(editingId).custom) {
    const { id, base, modified, custom, ...rest } = food; S.overrides[editingId] = rest;
  } else if (editingId && FOOD_MAP.get(editingId)?.custom) {
    const i = S.customFoods.findIndex((c) => c.id === editingId); S.customFoods[i] = Object.assign({}, food, { id: editingId });
  } else {
    rid = "c" + Date.now().toString(36);
    S.customFoods.push(Object.assign({}, food, { id: rid }));
  }
  buildFoods(); save();
  return rid;
}
export function deleteCustom(id) { S.customFoods = S.customFoods.filter((c) => c.id !== id); buildFoods(); save(); }
export function resetOverride(id) { delete S.overrides[id]; buildFoods(); save(); }

// ---- text normalisation for search (Arabic + Latin)
export function nrm(s) {
  return String(s || "").toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
}
