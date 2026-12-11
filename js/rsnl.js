/* Redactiesommen.nl — a bank of Groep 5 Midden and Groep 5 Eind questions taken
   from that site (see rsnl-data.js: [niveau, soort, question, answer, unit]).

   Each one becomes a template of its own with cat "rsnl", which is not in CATS,
   so none of them can ever turn up among the home-made redactiesommen: they are
   asked only from their own door. The site gives an open answer, the app wants
   four to choose from, so the three wrong ones are made here from the right
   one: off by one, by ten, by a hundred, or two digits swapped. */

const RSNL_LABEL = { m: "Groep 5 M", e: "Groep 5 E" };

/* "12,65" -> {v: 12.65, dec: 2}; a whole number has dec 0 */
function rsnlParse(a) {
  const dec = a.includes(",") ? a.split(",")[1].length : 0;
  return { v: Number(a.replace(",", ".")), dec };
}

function rsnlFmt(v, dec, unit) {
  const [w, f] = v.toFixed(dec).split(".");
  const whole = w.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return whole + (f ? "," + f : "") + (unit ? " " + unit : "");
}

function rsnlWrongs(a, dec) {
  const out = new Set();
  const r = x => Math.round(x * 100) / 100;
  let cand;
  if (dec) {                       // money and measures with a comma: a cent, ten cents, a euro off
    cand = [a + 0.1, a - 0.1, a + 1, a - 1, a + 0.05, a - 0.05, a + 0.5, a - 0.5, a + 10];
  } else {
    const s = String(a);
    const swap = s.length >= 2 ? Number(s.slice(0, -2) + s.slice(-1) + s.slice(-2, -1)) : null;
    cand = a >= 100 ? [a + 10, a - 10, a + 100, a - 100, swap, a + 1, a - 1]
         : a >= 20  ? [a + 10, a - 10, a + 1, a - 1, swap, a + 2, a - 2]
         :            [a + 1, a - 1, a + 2, a - 2, a + 10, a * 2, a + 3];
  }
  for (const v of cand) if (v != null && r(v) > 0 && r(v) !== r(a)) out.add(r(v));
  return [...out];
}

(function () {
  if (typeof RSNL === "undefined" || typeof TEMPLATES === "undefined") return;
  RSNL.forEach(([lv, cat, q, a, u], i) => {
    const { v: ans, dec } = rsnlParse(a);
    TEMPLATES.push({
      id: "rsnl-" + i,
      cat: "rsnl",
      rsnl: { i, lv, cat, label: RSNL_LABEL[lv] },
      variants: [{ nl: q }],
      gen() {
        const wr = rsnlWrongs(ans, dec);
        return { vars: { i }, textCorrect: rsnlFmt(ans, dec), textWrongs: wr.map(w => rsnlFmt(w, dec)) };
      }
    });
  });
})();
