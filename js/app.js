import { STR, CAT_ICON, CATS, MEALS } from "./i18n.js";
import * as C from "./calc.js";
import * as ST from "./store.js";

const UI = { view: "today", date: C.dstr(new Date()), range: 30, A: null, F: null, fq: "", fcat: "all" };
const $ = (s, r = document) => r.querySelector(s);
const lang = () => ST.S.settings.lang;
const t = (k, p) => { let s = (STR[lang()][k] ?? STR.en[k] ?? k); if (p) for (const x in p) s = s.replace("{" + x + "}", p[x]); return s; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n, d = 0) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const fname = (f) => (lang() === "ar" ? f.ar || f.en : f.en);
const falt = (f) => (lang() === "ar" ? f.en : f.ar);
const tname = (ty) => (lang() === "ar" ? ty.ar || ty.en : ty.en || ty.ar);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ico = (p, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  home: ico('<path d="M4 11l8-7 8 7"/><path d="M6 10v9a1 1 0 001 1h3v-6h4v6h3a1 1 0 001-1v-9"/>'),
  chart: ico('<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>'),
  apple: ico('<path d="M12 7c-2-2-6-1.5-7 2-1 3.5 1 9 3.5 10.5 1.5 1 2.5.2 3.5.2s2 .8 3.5-.2C18 18 20 12.500 19 9c-1-3.500-5-4-7-2z"/><path d="M12 7c0-2 1-3.500 3-4"/>'),
  sliders: ico('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  plus: ico('<path d="M12 5v14M5 12h14"/>', 2.4),
  search: ico('<circle cx="11" cy="11" r="6.500"/><path d="M20 20l-4-4"/>'),
  chev: ico('<path d="M9 5l7 7-7 7"/>', 2.2),
  close: ico('<path d="M6 6l12 12M18 6L6 18"/>', 2.2),
  flame: ico('<path d="M12 3c1 3 4 4.500 4 9a4 4 0 11-8 0c0-2 1-3 2-4 0 2 1 2.500 2 2 0-3-1-5 0-7z"/>'),
  trash: ico('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  back: ico('<path d="M15 5l-7 7 7 7"/>', 2.2),
  check: ico('<path d="M5 12l5 5L20 7"/>', 2.4),
  alert: ico('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'),
};
const flip = (s) => `<span class="flip">${s}</span>`;

// ------------------------------------------------------------------ helpers
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("on"), 1800);
}
function dateLabel(ds) {
  const today = C.dstr(new Date()), d = C.parse(ds);
  const main = ds === today ? t("today") : ds === C.addDays(today, -1) ? t("yesterday") : t("wd" + C.wdIndex(ds));
  const sub = new Intl.DateTimeFormat(lang() === "ar" ? "ar-u-nu-latn" : "en-GB", { day: "numeric", month: "long" }).format(d);
  return { main, sub };
}
function defaultMeal() {
  const h = new Date().getHours();
  return h < 10 ? "breakfast" : h < 12 ? "snack1" : h < 15 ? "lunch" : h < 18 ? "snack2" : h < 21 ? "dinner" : "snack3";
}
const stBadge = (st, kind) => {
  if (st === "none") return "";
  const k = st === "above" ? "st_above" : "st_" + st;
  return `<span class="badge b-${st}">${t(k)}</span>`;
};
const COL = { p: "var(--c-p)", f: "var(--c-f)", c: "var(--c-c)", fi: "var(--c-fi)" };

// ------------------------------------------------------------------ TODAY
function viewToday() {
  const S = ST.S, s = S.settings, date = UI.date;
  const type = C.typeFor(S, date), tg = C.targets(s, type), tot = C.totals(S, date), any = tot.n > 0;
  const pct = tg.kcal ? tot.kcal / tg.kcal : 0;
  const stK = C.status("target", tot.kcal, tg.kcal, s.tol, any);
  const left = tg.kcal - tot.kcal;
  const R = 76, CIRC = 2 * Math.PI * R, dash = Math.min(1, pct) * CIRC;
  const over = stK === "over";
  const dl = dateLabel(date);
  const stP = C.status("min", tot.p, tg.p, s.tol, any);
  let bn = { cls: "", icon: I.flame, text: t("banner_empty") };
  if (any) {
    if (stK === "over") bn = { cls: "bad", icon: I.alert, text: t("banner_over", { n: fmt(tot.kcal - tg.kcal) }) };
    else if (stK === "below") bn = { cls: "warn", icon: I.alert, text: t("banner_below", { n: fmt(left) }) };
    else if (stP === "below") bn = { cls: "warn", icon: I.alert, text: t("banner_protein", { n: fmt(tg.p - tot.p) }) };
    else bn = { cls: "ok", icon: I.check, text: t("banner_great") };
  }
  const tile = (key, label, kind, unit = "g") => {
    const v = tot[key], g = tg[key], st = C.status(kind, v, g, s.tol, any), w = g ? Math.min(100, v / g * 100) : 0;
    return `<div class="macro"><div class="nm"><span><i class="dot" style="background:${COL[key]}"></i> ${label}</span>${stBadge(st, kind)}</div>
      <div class="val num">${fmt(v)}<small> / ${fmt(g)} ${t("g")}</small></div><div class="bar"><i style="width:${w}%;background:${COL[key]}"></i></div></div>`;
  };
  // protein gap suggestions
  let gap = "";
  const need = tg.p - tot.p;
  if (need > 1) {
    const picks = ["chicken-breast", "egg-whole", "greek-yogurt-0"].map((id) => ST.FOOD_MAP.get(id)).filter(Boolean);
    gap = `<div class="card"><div class="row between"><b>${t("protein_gap")}</b><span class="badge b-below num">${fmt(need)} ${t("g")}</span></div>
      <div class="muted" style="font-size:13px;margin-top:4px">${t("gap_text", { n: fmt(need) })}</div>
      <div class="gap">${picks.map((f) => { const g = Math.round(need / (f.p / 100) / 5) * 5; return `<button class="it" data-act="gapAdd" data-id="${f.id}" data-g="${g}"><span>${esc(fname(f))}</span><span class="num">${fmt(g)} ${t("g")} · ${fmt(f.kcal * g / 100)} ${t("kcal")}</span></button>`; }).join("")}</div></div>`;
  }
  const dd = S.days[date] || {};
  const checkin = `<div class="card"><b>${t("checkin")}</b><div class="checkin">
      <div class="field"><label>${t("weight_kg")}</label><input class="inp num" type="number" inputmode="decimal" step="0.1" data-in="weight" value="${Number.isFinite(dd.weight) ? dd.weight : ""}" placeholder="—"></div>
      <div class="field"><label>${t("steps")}</label><input class="inp num" type="number" inputmode="numeric" step="100" data-in="steps" value="${Number.isFinite(dd.steps) ? dd.steps : ""}" placeholder="${fmt(type.steps)}"></div></div></div>`;
  const meals = MEALS.map(([key, em]) => {
    const es = (S.logs[date] || []).filter((e) => e.meal === key);
    const k = es.reduce((a, e) => a + e.kcal, 0);
    return `<div class="card meal"><div class="mhead"><div class="mico">${em}</div><div class="grow"><b>${t("meal_" + key)}</b><div class="muted num" style="font-size:12.5px">${es.length ? fmt(k) + " " + t("kcal") : t("empty_meal")}</div></div>
      <button class="iconbtn" data-act="addTo" data-meal="${key}" aria-label="${t("add_item")}">${I.plus}</button></div>
      ${es.map((e) => `<button class="entry" data-act="editEntry" data-id="${e.id}"><div class="grow"><div class="nm">${esc(lang() === "ar" ? e.ar || e.en : e.en)}</div><div class="qt num">${e.unit === "g" ? fmt(e.grams) + " " + t("g") : fmt(e.qty, 1).replace(/\.0$/, "") + " " + t("unit_" + e.unit) + " · " + fmt(e.grams) + " " + t("g")}</div></div><div class="kc">${fmt(e.kcal)}</div></button>`).join("")}</div>`;
  }).join("");
  return `
  <div class="top"><div class="brand"><div class="logo">${ico('<circle cx="12" cy="12" r="7.500"/><path d="M12 4.500a7.500 7.500 0 017.500 7.500" stroke="#3ee6a8" stroke-width="2.600"/>', 1.6)}</div><div><div class="h2">${t("appName")}</div><div class="muted" style="font-size:12px">${t("appTag")}</div></div></div>
    <button class="iconbtn num" data-act="lang" style="font-weight:700">${lang() === "ar" ? "EN" : "ع"}</button></div>
  <div class="datebar"><button class="iconbtn" data-act="day" data-n="-1">${flip(I.back)}</button>
    <div class="d"><b>${dl.main}</b><span class="muted" style="font-size:13px">${dl.sub}</span></div>
    <button class="iconbtn" data-act="day" data-n="1">${flip(I.chev)}</button></div>
  <div class="today-grid"><div class="today-side">
    <div class="hero"><div class="row between" style="margin-bottom:12px"><span class="eyebrow">${t("day_type")}</span>
        <button class="pill mint" data-act="typeSheet">${esc(tname(type))} ${flip(I.chev).replace("<svg", '<svg width="14" height="14"')}</button></div>
      <div class="ringwrap"><div class="ring"><svg viewBox="0 0 176 176"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ee6a8"/><stop offset="1" stop-color="#6ea8ff"/></linearGradient><linearGradient id="ro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b7c"/><stop offset="1" stop-color="#ffc857"/></linearGradient></defs>
          <circle cx="88" cy="88" r="${R}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="14"/>
          <circle cx="88" cy="88" r="${R}" fill="none" stroke="url(#${over ? "ro" : "rg"})" stroke-width="14" stroke-linecap="${dash > 2 ? "round" : "butt"}" stroke-dasharray="${dash} ${CIRC}" style="transition:stroke-dasharray .6s"/></svg>
          <div class="mid"><div class="big num">${fmt(Math.abs(left))}</div><div class="sub">${left >= 0 ? t("kcal") + " " + t("left") : t("kcal") + " " + t("over_by")}</div></div></div>
        <div class="herolist"><div><div class="k">${t("eaten")}</div><div class="v num">${fmt(tot.kcal)}</div></div><div><div class="k">${t("target")}</div><div class="v num">${fmt(tg.kcal)}</div></div><div><div class="k">${t("expenditure")}</div><div class="v num">${fmt(tg.tdee)}</div></div></div></div></div>
    <div class="banner ${bn.cls}"><span style="width:20px;flex:none">${bn.icon}</span><span>${bn.text}</span></div>
    <div class="macros">${tile("p", t("protein"), "min")}${tile("f", t("fat"), "target")}${tile("c", t("carbs"), "target")}${tile("fi", t("fiber"), "min")}</div>
    ${gap}${checkin}</div>
  <div class="today-main">${meals}</div></div>`;
}

// ------------------------------------------------------------------ PROGRESS
function windowDates(n) { const end = C.dstr(new Date()); return Array.from({ length: n }, (_, i) => C.addDays(end, i - n + 1)); }
function viewProgress() {
  const S = ST.S, s = S.settings, n = UI.range, dates = windowDates(n);
  // weight
  const W = dates.map((d, i) => ({ d, i, w: S.days[d] && S.days[d].weight })).filter((x) => Number.isFinite(x.w));
  let wchart = `<div class="empty">${t("no_weight")}</div>`, wstats = "";
  if (W.length) {
    const lo = Math.min(...W.map((x) => x.w)) - 0.5, hi = Math.max(...W.map((x) => x.w)) + 0.5;
    const X = (i) => 14 + (n > 1 ? i / (n - 1) : 0) * 312, Y = (v) => 14 + (1 - (v - lo) / (hi - lo || 1)) * 112;
    const pts = W.map((x) => [X(x.i), Y(x.w)]);
    const path = pts.map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = pts.length > 1 ? path + ` L${pts[pts.length - 1][0].toFixed(1)} 130 L${pts[0][0].toFixed(1)} 130 Z` : "";
    wchart = `<svg class="chart" viewBox="0 0 340 150"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ea8ff" stop-opacity=".35"/><stop offset="1" stop-color="#6ea8ff" stop-opacity="0"/></linearGradient></defs>
      ${[0, 1, 2].map((k) => `<line x1="14" x2="326" y1="${14 + k * 56}" y2="${14 + k * 56}" stroke="rgba(255,255,255,.07)"/>`).join("")}
      <text x="14" y="10" text-anchor="start">${fmt(hi, 1)}</text><text x="14" y="146" text-anchor="start">${fmt(lo, 1)}</text>
      ${area ? `<path d="${area}" fill="url(#wg)"/>` : ""}<path d="${path}" fill="none" stroke="#6ea8ff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.600" fill="#0b1224" stroke="#6ea8ff" stroke-width="2"/>`).join("")}</svg>`;
    const first = W[0], last = W[W.length - 1], ch = last.w - first.w, span = last.i - first.i;
    wstats = `<div class="stats"><div class="stat"><b class="num">${fmt(last.w, 1)}</b><span>${t("latest")} (kg)</span></div>
      <div class="stat"><b class="num">${ch > 0 ? "+" : ""}${fmt(ch, 1)}</b><span>${t("change_kg")}</span></div>
      <div class="stat"><b class="num">${span >= 3 ? (ch / span * 7 > 0 ? "+" : "") + fmt(ch / span * 7, 2) : "—"}</b><span>${t("avg_rate")}</span></div></div>`;
  }
  // calories
  const D = dates.map((d, i) => { const tot = C.totals(S, d); const tg = C.targets(s, C.typeFor(S, d)); return { d, i, tot, tg, any: tot.n > 0 }; });
  const logged = D.filter((x) => x.any);
  let cchart = `<div class="empty">${t("no_cal")}</div>`, cstats = "";
  if (logged.length) {
    const mx = Math.max(...D.map((x) => Math.max(x.tg.kcal, x.tot.kcal))) * 1.12;
    const bw = Math.max(2, Math.min(18, 300 / n - 2)), Y = (v) => 130 - (v / mx) * 116, X = (i) => 14 + (n > 1 ? i / (n - 1) : 0) * 312;
    const bars = logged.map((x) => { const st = C.status("target", x.tot.kcal, x.tg.kcal, s.tol, true); const col = st === "over" ? "#ff6b7c" : st === "below" ? "#ffc857" : "#3ee6a8";
      return `<rect x="${(X(x.i) - bw / 2).toFixed(1)}" y="${Y(x.tot.kcal).toFixed(1)}" width="${bw}" height="${(130 - Y(x.tot.kcal)).toFixed(1)}" rx="${Math.min(4, bw / 2)}" fill="${col}"/>`; }).join("");
    const tl = D.map((x, k) => (k ? "L" : "M") + X(x.i).toFixed(1) + " " + Y(x.tg.kcal).toFixed(1)).join(" ");
    cchart = `<svg class="chart" viewBox="0 0 340 150"><line x1="14" x2="326" y1="130" y2="130" stroke="rgba(255,255,255,.1)"/>${bars}<path d="${tl}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.600" stroke-dasharray="4 4"/>
      <text x="14" y="10">${fmt(mx)}</text></svg>`;
    const def = logged.reduce((a, x) => a + (C.actualTdee(S, x.d) - x.tot.kcal), 0);
    cstats = `<div class="stats"><div class="stat"><b class="num">${logged.length}</b><span>${t("logged_days")}</span></div><div class="stat"><b class="num">${fmt(logged.reduce((a, x) => a + x.tot.kcal, 0) / logged.length)}</b><span>${t("avg_kcal")}</span></div>
      <div class="stat"><b class="num">${fmt(def)}</b><span>${t("deficit_cum")}</span></div></div>
      <div class="row between muted" style="font-size:13px"><span>${t("fat_est")}</span><b class="num" style="color:var(--text)">${fmt(def / s.kcalPerKg, 2)} kg</b></div>`;
  }
  return `<div class="top"><h1 class="h1">${t("progress")}</h1></div>
  <div class="seg">${[7, 30, 90].map((r) => `<button class="${UI.range === r ? "on" : ""}" data-act="range" data-n="${r}">${t("range_" + r)}</button>`).join("")}</div>
  <div class="card"><div class="sec" style="margin:0 0 8px"><b>${t("weight_trend")}</b></div>${wstats}${wchart}</div>
  <div class="card"><div class="sec" style="margin:0 0 8px"><b>${t("cal_vs_target")}</b></div>${cchart}${cstats}</div>
  <div class="note">${t("estimates_note")}</div>`;
}

// ------------------------------------------------------------------ FOODS
function matchFoods(q, cat) {
  const n = ST.nrm(q);
  let list = ST.FOOD_LIST.filter((f) => cat === "all" || f.cat === cat);
  const key = (f) => ST.nrm(fname(f));
  if (!n) return list.slice().sort((a, b) => key(a).localeCompare(key(b), lang()));
  const scored = [];
  for (const f of list) {
    const en = ST.nrm(f.en), ar = ST.nrm(f.ar);
    const words = (en + " " + ar).split(/[\s,()\-]+/);
    let sc = 9;
    if (en.startsWith(n) || ar.startsWith(n)) sc = 0; else if (words.some((w) => w.startsWith(n))) sc = 1; else if (en.includes(n) || ar.includes(n)) sc = 2;
    if (sc < 9) scored.push([sc, f]);
  }
  return scored.sort((a, b) => a[0] - b[0] || key(a[1]).localeCompare(key(b[1]), lang())).map((x) => x[1]);
}
function foodRow(f, act) {
  return `<button class="item" data-act="${act}" data-id="${f.id}"><div class="ic">${CAT_ICON[f.cat] || "🍽️"}</div>
    <div class="grow"><div class="t">${esc(fname(f))} ${f.custom ? '<span class="badge b-above">★</span>' : f.modified ? '<span class="badge b-below">✎</span>' : ""}</div>
    <div class="s">${esc(falt(f) || "")} · ${t("state_" + f.state)}</div></div>
    <div style="text-align:end"><div class="num" style="font-weight:700">${fmt(f.kcal)} <small class="muted">${t("kcal")}</small></div><div class="s num">${lang() === "ar" ? "ب" : "P"} ${fmt(f.p, 1)} · ${lang() === "ar" ? "د" : "F"} ${fmt(f.f, 1)} · ${lang() === "ar" ? "ك" : "C"} ${fmt(f.c, 1)}</div></div></button>`;
}
const catChips = (cur, act) => `<div class="chips"><button class="chip ${cur === "all" ? "on" : ""}" data-act="${act}" data-cat="all">${t("all")}</button>${CATS.filter((c) => c !== "Other").map((c) => `<button class="chip ${cur === c ? "on" : ""}" data-act="${act}" data-cat="${esc(c)}">${CAT_ICON[c]} ${t("cat_" + c)}</button>`).join("")}</div>`;
function viewFoods() {
  const list = matchFoods(UI.fq, UI.fcat);
  return `<div class="top"><div><h1 class="h1">${t("foods")}</h1><div class="muted" style="font-size:13px" id="fcount">${t("food_count", { n: list.length })}</div></div><button class="iconbtn" data-act="newFood">${I.plus}</button></div>
  <div class="search">${I.search}<input class="inp" id="fq" value="${esc(UI.fq)}" placeholder="${t("search_ph")}" autocomplete="off"></div>${catChips(UI.fcat, "fcat")}
  <div class="card" style="padding:6px 14px" id="flist">${list.map((f) => foodRow(f, "editFood")).join("") || `<div class="empty">${t("no_results")}</div>`}</div>`;
}

// ------------------------------------------------------------------ PLAN
function kv(label, key, val, step, hint, scale = 1) {
  return `<div class="kv"><div class="l">${label}${hint ? `<small>${hint}</small>` : ""}</div><input class="inp num" type="number" inputmode="decimal" step="${step}" data-set="${key}" data-scale="${scale}" value="${+(val * scale).toFixed(4)}"></div>`;
}
function viewPlan() {
  const S = ST.S, s = S.settings, ws = C.weekStats(S);
  const bmi = s.weight / Math.pow(s.height / 100, 2);
  const rateMsg = ws.pct > 0.01 ? t("rate_fast") : ws.pct >= 0.0025 ? t("rate_ok") : t("rate_slow");
  const types = S.dayTypes.map((ty) => { const tg = C.targets(s, ty); return `<div class="typecard">
    <div class="g2"><div class="field"><label>${t("name_en")}</label><input class="inp" data-type="${ty.id}" data-f="en" value="${esc(ty.en)}"></div><div class="field"><label>${t("name_ar")}</label><input class="inp" dir="rtl" data-type="${ty.id}" data-f="ar" value="${esc(ty.ar)}"></div></div>
    <div class="g2" style="margin-top:10px">${[["steps", "steps"], ["cardio", "cardio_min"], ["rope", "rope_min"], ["other", "other_kcal"]].map(([f, l]) => `<div class="field"><label>${t(l)}</label><input class="inp num" type="number" inputmode="decimal" data-type="${ty.id}" data-f="${f}" value="${ty[f]}"></div>`).join("")}</div>
    <div class="row between" style="margin-top:12px"><div class="muted num" style="font-size:13px">${t("expected_tdee")} <b style="color:var(--text)">${fmt(tg.tdee)}</b> · ${t("target_kcal")} <b style="color:var(--mint)">${fmt(tg.kcal)}</b></div>
    ${S.dayTypes.length > 1 ? `<button class="iconbtn" data-act="delType" data-id="${ty.id}">${I.trash}</button>` : ""}</div></div>`; }).join("");
  return `<div class="top"><h1 class="h1">${t("plan")}</h1><div class="langsw"><button class="${lang() === "ar" ? "on" : ""}" data-act="setLang" data-l="ar">ع</button><button class="${lang() === "en" ? "on" : ""}" data-act="setLang" data-l="en">EN</button></div></div>
  <div class="card"><div class="h2" style="margin-bottom:6px">${t("profile")}</div>
    <div class="kv"><div class="l">${t("sex")}</div><div class="langsw"><button class="${s.sex === "male" ? "on" : ""}" data-act="sex" data-v="male">${t("male")}</button><button class="${s.sex === "female" ? "on" : ""}" data-act="sex" data-v="female">${t("female")}</button></div></div>
    ${kv(t("age"), "age", s.age, 1)}${kv(t("weight"), "weight", s.weight, 0.1)}${kv(t("height"), "height", s.height, 1)}
    <div class="row between" style="margin-top:10px"><div class="pill">${t("bmr")}: <b class="num">${fmt(C.bmr(s))}</b></div><div class="pill">${t("bmi")}: <b class="num">${fmt(bmi, 1)}</b></div></div></div>
  <div class="card"><div class="h2" style="margin-bottom:6px">${t("schedule")}</div>
    ${S.schedule.map((id, i) => `<div class="kv"><div class="l">${t("wd" + i)}</div><select class="inp" style="width:62%;height:42px" data-sched="${i}">${S.dayTypes.map((ty) => `<option value="${ty.id}" ${ty.id === id ? "selected" : ""}>${esc(tname(ty))}</option>`).join("")}</select></div>`).join("")}
    <div class="g2" style="margin-top:12px"><div class="stat"><b class="num">${fmt(ws.avgK)}</b><span>${t("week_avg")} (${t("target_kcal")})</span></div><div class="stat"><b class="num">${fmt(ws.def)}</b><span>${t("avg_deficit")}</span></div></div>
    <div class="row between muted" style="font-size:13px;margin-top:10px"><span>${t("weekly_loss")}</span><b class="num" style="color:var(--text)">${fmt(ws.perWeek, 2)} kg · ${fmt(ws.pct * 100, 2)}% ${t("weekly_pct")}</b></div>
    <div class="banner ${ws.pct > 0.01 || ws.pct < 0.0025 ? "warn" : "ok"}" style="margin:10px 0 0">${rateMsg}</div></div>
  <div class="sec"><div class="h2">${t("day_types")}</div></div>${types}
  <button class="btn ghost block" data-act="addType" style="margin-bottom:14px">${I.plus.replace("<svg", '<svg width="18" height="18"')} ${t("add_day_type")}</button>
  <div class="card"><div class="h2" style="margin-bottom:6px">${t("params")}</div>
    ${kv(t("deficit") + " (%)", "deficit", s.deficit, 1, "", 100)}${kv(t("prot_gkg"), "protGkg", s.protGkg, 0.1)}${kv(t("fat_gkg"), "fatGkg", s.fatGkg, 0.1)}${kv(t("min_carb"), "minCarb", s.minCarb, 5)}${kv(t("fiber_1000"), "fiberPer1000", s.fiberPer1000, 1)}
    ${kv(t("tol") + " (%)", "tol", s.tol, 1, "", 100)}${kv(t("base_factor"), "baseFactor", s.baseFactor, 0.05)}${kv(t("base_steps"), "baseSteps", s.baseSteps, 100)}${kv(t("kcal_step"), "kcalPerStep", s.kcalPerStep, 0.005)}
    ${kv(t("cardio_kcal"), "cardioKcal", s.cardioKcal, 0.5)}${kv(t("rope_kcal"), "ropeKcal", s.ropeKcal, 0.5)}${kv(t("kcal_per_kg"), "kcalPerKg", s.kcalPerKg, 100)}</div>
  <div class="card"><div class="h2" style="margin-bottom:10px">${t("backup")}</div>
    <div class="g2"><button class="btn ghost sm" data-act="expJson">${t("export_json")}</button><button class="btn ghost sm" data-act="impJson">${t("import_json")}</button></div>
    <button class="btn ghost sm block" style="margin-top:10px" data-act="expCsv">${t("export_csv")}</button>
    <button class="btn danger sm block" style="margin-top:10px" data-act="resetAll">${I.trash.replace("<svg", '<svg width="16" height="16"')} ${t("reset_all")}</button>
    <input type="file" id="impfile" accept="application/json,.json" hidden><div class="note">${t("backup_note")}</div></div>
  <div class="note">${t("estimates_note")}</div>`;
}

// ------------------------------------------------------------------ SHEETS
const sheetEl = () => $("#sheet"), scrimEl = () => $("#scrim");
function showSheet() { sheetEl().classList.add("on"); scrimEl().classList.add("on"); document.body.style.overflow = "hidden"; }
function closeSheet() { sheetEl().classList.remove("on"); scrimEl().classList.remove("on"); document.body.style.overflow = ""; UI.A = null; UI.F = null; UI.confirm = null; }
function setSheet(head, body, foot) { sheetEl().innerHTML = `<div class="grab"></div><div class="sh">${head}</div><div class="sb" id="sb">${body}</div>${foot ? `<div class="sf">${foot}</div>` : ""}`; showSheet(); }
const xbtn = `<button class="iconbtn" data-act="closeSheet" aria-label="${"close"}">${I.close}</button>`;

function confirmSheet(msg, okLabel, onOk) {
  UI.confirm = onOk;
  setSheet(`<div class="h2">${msg}</div>${xbtn}`, "", `<div class="g2"><button class="btn ghost" data-act="closeSheet">${t("cancel")}</button><button class="btn danger" data-act="confirmOk">${okLabel}</button></div>`);
}

// ---- add / edit entry
function openAdd(meal) { UI.A = { mode: "add", step: "search", q: "", cat: "all", meal: meal || defaultMeal(), food: null, qty: 100, unit: "g" }; renderAdd(); }
function addList() {
  const A = UI.A, list = matchFoods(A.q, A.cat);
  return list.map((f) => foodRow(f, "pick")).join("") || `<div class="empty">${t("no_results")}</div>`;
}
function renderAdd() {
  const A = UI.A;
  if (A.step === "qty") return renderQty();
  const rec = !A.q && A.cat === "all" ? ST.S.recents.map((id) => ST.FOOD_MAP.get(id)).filter(Boolean) : [];
  setSheet(`<div class="h2">${t("add_food")}</div>${xbtn}`,
    `<div class="search">${I.search}<input class="inp" id="q" value="${esc(A.q)}" placeholder="${t("search_ph")}" autocomplete="off"></div>${catChips(A.cat, "acat")}
     ${rec.length ? `<div class="eyebrow" style="margin:6px 2px 6px">${t("recent")}</div><div class="chips">${rec.map((f) => `<button class="chip" data-act="pick" data-id="${f.id}">${CAT_ICON[f.cat]} ${esc(fname(f))}</button>`).join("")}</div>` : ""}
     <div id="sh-list">${addList()}</div>`,
    `<button class="btn ghost block" data-act="newFoodFromAdd">${I.plus.replace("<svg", '<svg width="18" height="18"')} ${t("create_food")}</button>`);
}
const stepFor = (u) => (u === "g" || u === "ml" ? 10 : u === "kg" || u === "L" ? 0.1 : 0.5);
function unitGrams(f, u) { const g = C.toGrams(f, 1, u); return g; }
function renderQty() {
  const A = UI.A, f = A.food, edit = A.mode === "edit";
  setSheet(`<div class="row" style="gap:10px">${edit ? "" : `<button class="iconbtn" data-act="backSearch">${flip(I.back)}</button>`}<div class="h2">${esc(fname(f))}</div></div>${xbtn}`,
    `<div class="row" style="margin-bottom:14px"><div class="item" style="border:0;padding:0"><div class="ic">${CAT_ICON[f.cat] || "🍽️"}</div><div class="grow"><div class="s">${esc(falt(f) || "")} · ${t("state_" + f.state)}</div><div class="s num">${t("per100")}: ${fmt(f.kcal)} ${t("kcal")} · ${fmt(f.p, 1)} / ${fmt(f.f, 1)} / ${fmt(f.c, 1)}</div></div></div></div>
     <div class="field"><label>${t("quantity")}</label><div class="qtybox"><button class="step" data-act="qstep" data-d="-1">−</button><input class="inp num" id="qty" type="number" inputmode="decimal" step="any" value="${A.qty}"><button class="step" data-act="qstep" data-d="1">+</button></div></div>
     <div class="chips" style="margin-top:12px" id="units">${C.UNIT_LIST.map((u) => `<button class="chip ${A.unit === u ? "on" : ""}" data-act="unit" data-u="${u}" style="${u === "piece" && !f.piece ? "opacity:.4" : ""}">${t("unit_" + u)}</button>`).join("")}</div>
     ${A.unit === "g" || A.unit === "ml" ? `<div class="chips">${[50, 100, 150, 200, 250].map((n) => `<button class="chip" data-act="quick" data-n="${n}">${n}</button>`).join("")}</div>` : ""}
     <div class="eyebrow" style="margin:12px 2px 6px">${t("meal")}</div><div class="chips">${MEALS.map(([k, em]) => `<button class="chip ${A.meal === k ? "on" : ""}" data-act="meal" data-m="${k}">${em} ${t("meal_" + k)}</button>`).join("")}</div>
     <div class="eyebrow" style="margin:14px 2px 0">${t("nutrition_for")} <span id="gh" class="num"></span></div><div class="prev" id="prev"></div>`,
    `<div class="${edit ? "g2" : ""}">${edit ? `<button class="btn danger" data-act="delEntry">${I.trash.replace("<svg", '<svg width="18" height="18"')} ${t("delete")}</button>` : ""}<button class="btn block" id="okbtn" data-act="commit">${edit ? t("save") : t("add_to_log")}</button></div>`);
  updatePrev();
}
function updatePrev() {
  const A = UI.A; if (!A || !A.food) return;
  const g = C.toGrams(A.food, A.qty, A.unit), ok = g != null;
  const n = ok ? C.nutrients(A.food, g) : { kcal: 0, p: 0, f: 0, c: 0 };
  const el = $("#prev"); if (!el) return;
  el.innerHTML = [[n.kcal, t("kcal"), 0], [n.p, t("protein"), 1], [n.f, t("fat"), 1], [n.c, t("carbs"), 1]].map(([v, l, d]) => `<div><b class="num">${fmt(v, d)}</b><span>${l}</span></div>`).join("");
  $("#gh").textContent = ok ? t("approx_g", { n: fmt(g) }) : t("need_piece");
  const b = $("#okbtn"); if (b) { b.disabled = !ok; b.style.opacity = ok ? 1 : .45; }
}
function commitEntry() {
  const A = UI.A, S = ST.S, f = A.food, g = C.toGrams(f, A.qty, A.unit);
  if (g == null) return toast(t("need_piece"));
  const n = C.nutrients(f, g), ds = UI.date;
  S.logs[ds] = S.logs[ds] || [];
  if (A.mode === "edit") {
    const e = S.logs[ds].find((x) => x.id === A.entryId); if (e) Object.assign(e, { meal: A.meal, qty: +A.qty, unit: A.unit, grams: g }, n);
  } else {
    S.logs[ds].push(Object.assign({ id: uid(), meal: A.meal, foodId: f.id, en: f.en, ar: f.ar, qty: +A.qty, unit: A.unit, grams: g }, n));
    S.recents = [f.id, ...S.recents.filter((x) => x !== f.id)].slice(0, 10);
  }
  S.lastUse[f.id] = { qty: +A.qty, unit: A.unit };
  ST.save(); closeSheet(); render(); toast(A.mode === "edit" ? t("saved") : "✓ " + fname(f));
}

// ---- day type sheet
function openTypeSheet() {
  const S = ST.S, cur = S.days[UI.date] && S.days[UI.date].typeId;
  const row = (id, name, sub, on) => `<button class="item" data-act="pickType" data-id="${id}"><div class="ic">${on ? I.check : ""}</div><div class="grow"><div class="t">${name}</div><div class="s num">${sub}</div></div></button>`;
  setSheet(`<div class="h2">${t("plan_for")}</div>${xbtn}`, row("", t("use_schedule"), `${esc(tname(S.dayTypes.find((x) => x.id === S.schedule[C.wdIndex(UI.date)]) || S.dayTypes[0]))}`, !cur) +
    S.dayTypes.map((ty) => { const tg = C.targets(S.settings, ty); return row(ty.id, esc(tname(ty)), `${t("target_kcal")} ${fmt(tg.kcal)} · ${t("expected_tdee")} ${fmt(tg.tdee)}`, cur === ty.id); }).join(""));
}

// ---- food form
function openFoodForm(id, fromAdd) {
  const f = id ? ST.FOOD_MAP.get(id) : { cat: "Other", state: "Ready", en: "", ar: "", kcal: "", p: "", f: "", c: "", fi: "", piece: 0, dens: 0 };
  UI.F = { id: id || null, fromAdd: !!fromAdd, custom: !!(f && f.custom) };
  const num = (k, l, step = "any") => `<div class="field"><label>${l}</label><input class="inp num" type="number" inputmode="decimal" step="${step}" data-ff="${k}" value="${f[k] === 0 && (k === "piece" || k === "dens") ? "" : f[k]}"></div>`;
  setSheet(`<div class="h2">${id ? t("edit_food") : t("new_food")}</div>${xbtn}`,
    `<div class="g2"><div class="field"><label>${t("food_name_en")}</label><input class="inp" data-ff="en" value="${esc(f.en)}"></div><div class="field"><label>${t("food_name_ar")}</label><input class="inp" dir="rtl" data-ff="ar" value="${esc(f.ar)}"></div></div>
     <div class="g2" style="margin-top:10px"><div class="field"><label>${t("category")}</label><select class="inp" data-ff="cat">${CATS.map((c) => `<option value="${esc(c)}" ${c === f.cat ? "selected" : ""}>${t("cat_" + c)}</option>`).join("")}</select></div>
     <div class="field"><label>&nbsp;</label><select class="inp" data-ff="state">${["Raw", "Cooked", "Dry", "Dried", "Liquid", "Pickled", "Canned", "Ready"].map((c) => `<option value="${c}" ${c === f.state ? "selected" : ""}>${t("state_" + c)}</option>`).join("")}</select></div></div>
     <div class="eyebrow" style="margin:14px 2px 6px">${t("per100")}</div>
     <div class="g3">${num("kcal", t("kcal"))}${num("p", t("protein"))}${num("f", t("fat"))}${num("c", t("carbs"))}${num("fi", t("fiber"))}</div>
     <div class="g2" style="margin-top:10px">${num("piece", t("piece_weight"))}${num("dens", t("density"))}</div>
     ${f.noteEn || f.noteAr ? `<div class="note">${esc(lang() === "ar" ? f.noteAr || f.noteEn : f.noteEn)}</div>` : ""}
     ${f.src ? `<div class="note">${t("src_" + f.src)}</div>` : ""}`,
    `<div class="${id ? "g2" : ""}">${id && f.custom ? `<button class="btn danger" data-act="delFood">${t("delete")}</button>` : ""}${id && f.modified ? `<button class="btn ghost" data-act="resetFood">${t("reset_food")}</button>` : ""}<button class="btn block" data-act="saveFood">${t("save")}</button></div>`);
}
function readFoodForm() {
  const o = {}; document.querySelectorAll("[data-ff]").forEach((el) => { o[el.dataset.ff] = el.value; });
  const f = { cat: o.cat, state: o.state, en: o.en.trim(), ar: o.ar.trim(), kcal: parseFloat(o.kcal), p: parseFloat(o.p) || 0, f: parseFloat(o.f) || 0, c: parseFloat(o.c) || 0, fi: parseFloat(o.fi) || 0, piece: parseFloat(o.piece) || 0, dens: parseFloat(o.dens) || 0, src: UI.F.custom || !UI.F.id ? "User-provided" : (ST.FOOD_MAP.get(UI.F.id).src) };
  if (!f.en && !f.ar) return null; if (!f.en) f.en = f.ar; if (!f.ar) f.ar = f.en; if (!isFinite(f.kcal)) return null;
  return f;
}

// ------------------------------------------------------------------ RENDER
function render() {
  const S = ST.S, y = window.scrollY;
  document.documentElement.lang = lang(); document.documentElement.dir = lang() === "ar" ? "rtl" : "ltr";
  const views = { today: viewToday, progress: viewProgress, foods: viewFoods, plan: viewPlan };
  const nav = [["today", I.home], ["progress", I.chart], ["foods", I.apple], ["plan", I.sliders]];
  const tab = ([v, ic]) => `<button class="tab ${UI.view === v ? "on" : ""}" data-act="nav" data-v="${v}">${ic}<span>${t("nav_" + v)}</span></button>`;
  $("#app").innerHTML = `<div class="shell"><aside class="rail"><div class="brand"><div class="logo">${ico('<circle cx="12" cy="12" r="7.500"/><path d="M12 4.500a7.500 7.500 0 017.500 7.500" stroke="#3ee6a8" stroke-width="2.600"/>', 1.6)}</div><div><div class="h2">${t("appName")}</div><div class="muted" style="font-size:12px">${t("appTag")}</div></div></div>
    ${nav.map(([v, ic]) => `<button class="nav ${UI.view === v ? "on" : ""}" data-act="nav" data-v="${v}">${ic}<span>${t("nav_" + v)}</span></button>`).join("")}
    <button class="btn" data-act="addFab">${I.plus.replace("<svg", '<svg width="20" height="20"')} ${t("add_food")}</button></aside>
    <main class="view">${views[UI.view]()}</main></div>
    <nav class="dock">${tab(nav[0])}${tab(nav[1])}<button class="fab" data-act="addFab" aria-label="${t("add_food")}">${I.plus}</button>${tab(nav[2])}${tab(nav[3])}</nav>`;
  window.scrollTo(0, y);
}
const keepScroll = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

// ------------------------------------------------------------------ EVENTS
const NATIVE = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
async function download(name, text, mime) {
  if (NATIVE()) {
    try {
      const { Filesystem, Share } = window.Capacitor.Plugins;
      const r = await Filesystem.writeFile({ path: name, data: text, directory: "CACHE", encoding: "utf8" });
      await Share.share({ title: name, files: [r.uri] });
      return;
    } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return; toast("⚠ " + (e.message || e)); return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csv() {
  const S = ST.S, rows = [["date", "meal", "food_en", "food_ar", "quantity", "unit", "grams", "kcal", "protein_g", "fat_g", "carbs_g", "fiber_g"]];
  for (const d of Object.keys(S.logs).sort()) for (const e of S.logs[d]) rows.push([d, e.meal, e.en, e.ar, e.qty, e.unit, +e.grams.toFixed(1), +e.kcal.toFixed(1), +e.p.toFixed(1), +e.f.toFixed(1), +e.c.toFixed(1), +e.fi.toFixed(1)]);
  return "﻿" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}
const ACT = {
  nav: (el) => { UI.view = el.dataset.v; render(); window.scrollTo(0, 0); },
  lang: () => { ST.S.settings.lang = lang() === "ar" ? "en" : "ar"; ST.save(); render(); },
  setLang: (el) => { ST.S.settings.lang = el.dataset.l; ST.save(); render(); },
  day: (el) => { UI.date = C.addDays(UI.date, +el.dataset.n); render(); },
  typeSheet: () => openTypeSheet(),
  pickType: (el) => { const S = ST.S; S.days[UI.date] = S.days[UI.date] || {}; if (el.dataset.id) S.days[UI.date].typeId = el.dataset.id; else delete S.days[UI.date].typeId; ST.save(); closeSheet(); render(); },
  addFab: () => openAdd(), addTo: (el) => openAdd(el.dataset.meal),
  closeSheet: () => closeSheet(),
  confirmOk: () => { const f = UI.confirm; closeSheet(); if (f) f(); },
  acat: (el) => { UI.A.cat = el.dataset.cat; renderAdd(); },
  pick: (el) => { const A = UI.A, f = ST.FOOD_MAP.get(el.dataset.id); if (!f) return; const lu = ST.S.lastUse[f.id]; A.food = f; A.qty = lu ? lu.qty : 100; A.unit = lu && (lu.unit !== "piece" || f.piece) ? lu.unit : "g"; A.step = "qty"; renderQty(); },
  backSearch: () => { UI.A.step = "search"; renderAdd(); },
  qstep: (el) => { const A = UI.A, d = +el.dataset.d, st = stepFor(A.unit); A.qty = Math.max(st, +(((+A.qty || 0) + d * st)).toFixed(3)); $("#qty").value = A.qty; updatePrev(); },
  quick: (el) => { UI.A.qty = +el.dataset.n; $("#qty").value = UI.A.qty; updatePrev(); },
  unit: (el) => {
    const A = UI.A, f = A.food, u = el.dataset.u;
    if (u === "piece" && !f.piece) return toast(t("need_piece"));
    const g = C.toGrams(f, A.qty, A.unit), ug = unitGrams(f, u);
    if (g != null && ug) { let q = g / ug; q = u === "piece" ? Math.max(0.5, Math.round(q * 2) / 2) : +q.toFixed(2); A.qty = q; }
    A.unit = u; renderQty();
  },
  meal: (el) => { UI.A.meal = el.dataset.m; renderQty(); },
  commit: () => commitEntry(),
  editEntry: (el) => { const e = (ST.S.logs[UI.date] || []).find((x) => x.id === el.dataset.id); if (!e) return; const f = ST.FOOD_MAP.get(e.foodId);
    if (!f) return confirmSheet(t("delete_entry_q"), t("delete"), () => { ST.S.logs[UI.date] = ST.S.logs[UI.date].filter((x) => x.id !== e.id); ST.save(); render(); });
    UI.A = { mode: "edit", step: "qty", entryId: e.id, food: f, qty: e.qty, unit: e.unit, meal: e.meal }; renderQty(); },
  delEntry: () => { const id = UI.A.entryId; confirmSheet(t("delete_entry_q"), t("delete"), () => { ST.S.logs[UI.date] = ST.S.logs[UI.date].filter((x) => x.id !== id); ST.save(); render(); }); },
  gapAdd: (el) => { const f = ST.FOOD_MAP.get(el.dataset.id); UI.A = { mode: "add", step: "qty", q: "", cat: "all", meal: defaultMeal(), food: f, qty: +el.dataset.g, unit: "g" }; renderQty(); },
  newFood: () => openFoodForm(null, false), newFoodFromAdd: () => openFoodForm(null, true), editFood: (el) => openFoodForm(el.dataset.id, false),
  saveFood: () => {
    const f = readFoodForm(); if (!f) return toast("⚠ " + t("food_name_en") + " / " + t("kcal"));
    const from = UI.F.fromAdd, A = UI.A, id = ST.saveFood(f, UI.F.id);
    if (from) { const meal = A ? A.meal : defaultMeal(); UI.A = { mode: "add", step: "qty", q: "", cat: "all", meal, food: ST.FOOD_MAP.get(id), qty: 100, unit: "g" }; UI.F = null; renderQty(); } else { closeSheet(); render(); }
    toast(t("saved"));
  },
  delFood: () => { const id = UI.F.id; confirmSheet(t("delete_food_q"), t("delete"), () => { ST.deleteCustom(id); render(); }); },
  resetFood: () => { ST.resetOverride(UI.F.id); closeSheet(); render(); },
  fcat: (el) => { UI.fcat = el.dataset.cat; keepScroll(); },
  range: (el) => { UI.range = +el.dataset.n; render(); },
  sex: (el) => { ST.S.settings.sex = el.dataset.v; ST.save(); keepScroll(); },
  addType: () => { ST.S.dayTypes.push({ id: "t" + Date.now().toString(36), en: "New day type", ar: "نوع يوم جديد", steps: 8000, cardio: 0, rope: 0, other: 0 }); ST.save(); keepScroll(); },
  delType: (el) => confirmSheet(t("delete_type_q"), t("delete"), () => { const S = ST.S, id = el.dataset.id; S.dayTypes = S.dayTypes.filter((x) => x.id !== id); S.schedule = S.schedule.map((x) => (x === id ? S.dayTypes[0].id : x)); for (const d in S.days) if (S.days[d].typeId === id) delete S.days[d].typeId; ST.save(); keepScroll(); }),
  expJson: () => download(`mizan-backup-${C.dstr(new Date())}.json`, JSON.stringify(ST.S, null, 1), "application/json"),
  expCsv: () => download(`mizan-log-${C.dstr(new Date())}.csv`, csv(), "text/csv"),
  impJson: () => $("#impfile").click(),
  resetAll: () => confirmSheet(t("confirm_reset"), t("reset_all"), () => { ST.resetAll(); render(); }),
};
document.addEventListener("click", (e) => { const el = e.target.closest("[data-act]"); if (el && ACT[el.dataset.act]) { e.preventDefault(); ACT[el.dataset.act](el); } });
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "q") { UI.A.q = el.value; $("#sh-list").innerHTML = addList(); }
  else if (el.id === "fq") { UI.fq = el.value; const list = matchFoods(UI.fq, UI.fcat); $("#flist").innerHTML = list.map((f) => foodRow(f, "editFood")).join("") || `<div class="empty">${t("no_results")}</div>`; $("#fcount").textContent = t("food_count", { n: list.length }); }
  else if (el.id === "qty") { UI.A.qty = el.value === "" ? "" : +el.value; updatePrev(); }
});
document.addEventListener("change", (e) => {
  const el = e.target, S = ST.S;
  if (el.dataset.in) { const d = (S.days[UI.date] = S.days[UI.date] || {}), v = parseFloat(el.value); if (isFinite(v) && v >= 0) d[el.dataset.in] = v; else delete d[el.dataset.in]; ST.save(); toast(t("saved")); }
  else if (el.dataset.set) { const v = parseFloat(el.value) / (+el.dataset.scale || 1); if (isFinite(v) && v >= 0) { S.settings[el.dataset.set] = v; ST.save(); } keepScroll(); }
  else if (el.dataset.type) { const ty = S.dayTypes.find((x) => x.id === el.dataset.type), f = el.dataset.f; if (ty) { ty[f] = f === "en" || f === "ar" ? el.value : Math.max(0, parseFloat(el.value) || 0); ST.save(); keepScroll(); } }
  else if (el.dataset.sched !== undefined) { S.schedule[+el.dataset.sched] = el.value; ST.save(); keepScroll(); }
  else if (el.id === "impfile" && el.files[0]) {
    const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d || !d.settings || !d.dayTypes) throw 0; ST.replaceAll(d); render(); toast(t("imported")); } catch (x) { toast("⚠ " + t("import_bad")); } }; r.readAsText(el.files[0]); el.value = "";
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); if (e.key === "Enter" && e.target.id === "qty") { e.preventDefault(); commitEntry(); } });

// ------------------------------------------------------------------ INIT
ST.load();
$("#scrim").addEventListener("click", closeSheet);
render();
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !window.__NO_SW__ && !NATIVE()) navigator.serviceWorker.register("sw.js").catch(() => {});
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
if (NATIVE() && window.Capacitor.Plugins.App) {
  window.Capacitor.Plugins.App.addListener("backButton", () => {
    if (sheetEl().classList.contains("on")) closeSheet();
    else if (UI.view !== "today") { UI.view = "today"; render(); window.scrollTo(0, 0); }
    else window.Capacitor.Plugins.App.exitApp();
  });
}
window.__app = { UI, ST, C, render };
