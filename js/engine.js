/* Turkish suffix helper — vowel harmony + buffer letters, with apostrophe for
   proper names. Used only for {name_in} / {name_de} / {name_e} / {name_i} tokens
   in Turkish phrasings, so names read naturally (Milan'ın, Lea'nın, Emma'nın). */
function trEk(name, type) {
  const vowels = "aeıioöuüâîû";
  let lv = "";
  for (let i = name.length - 1; i >= 0; i--) {
    const c = name[i].toLowerCase();
    if (vowels.includes(c)) { lv = c; break; }
  }
  const lastChar = name[name.length - 1].toLowerCase();
  // names ending in -y (Romy, Britney, Joey) inflect like a front vowel ending
  const yEnd = lastChar === "y";
  if (yEnd) lv = "i";
  const back = "aıouâû".includes(lv);           // kalın ünlü
  const hi = ({ a: "ı", "â": "ı", "ı": "ı", o: "u", u: "u", "û": "u",
                e: "i", i: "i", "î": "i", "ö": "ü", "ü": "ü" })[lv] || "i"; // I-tipi
  const lo = back ? "a" : "e";                   // A-tipi
  const endsVowel = vowels.includes(lastChar) || yEnd;
  const hard = "pçtksşfh".includes(lastChar);
  let suf;
  if (type === "in") suf = (endsVowel ? "n" : "") + hi + "n";        // genitif
  else if (type === "i") suf = (endsVowel ? "y" : "") + hi;          // belirtme
  else if (type === "e") suf = (endsVowel ? "y" : "") + lo;          // yönelme
  else if (type === "de") suf = (hard ? "t" : "d") + lo;             // bulunma
  else suf = "";
  return name + "'" + suf;
}

/* ---------- clock helpers (CITO/DIA: klokkijken) ----------
   Note the language trap this exists to teach: 3:30 is "half VIER" in Dutch
   (half TO four), "half past three" in English, "üç buçuk" in Turkish.
   Times are stored numerically and spoken per language at render time. */
const HOUR_WORDS = {
  nl: ["twaalf", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf"],
  en: ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"]
};
const TR_HOUR     = ["on iki", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir"];
const TR_HOUR_ACC = ["on ikiyi", "biri", "ikiyi", "üçü", "dördü", "beşi", "altıyı", "yediyi", "sekizi", "dokuzu", "onu", "on biri"];
const TR_HOUR_DAT = ["on ikiye", "bire", "ikiye", "üçe", "dörde", "beşe", "altıya", "yediye", "sekize", "dokuza", "ona", "on bire"];

/* Turkish locative on a clock reading: 16:40'ta, 17:00'de, 14:10'da, 18:25'te.
   The suffix harmonises with how the time is SPOKEN, so read the number first. */
const TR_UNITS = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_TENS  = ["", "on", "yirmi", "otuz", "kırk", "elli"];
function trReadNum(n) {
  if (n === 0) return "sıfır";
  const t = Math.floor(n / 10), u = n % 10;
  return [TR_TENS[t], TR_UNITS[u]].filter(Boolean).join(" ");
}
function trTimeLoc(timeStr) {
  const [hh, mm] = String(timeStr).split(":").map(Number);
  const spoken = mm === 0 ? trReadNum(hh) : trReadNum(mm);
  const word = spoken.split(" ").pop();
  const vowels = "aeıioöuü";
  let lv = "e";
  for (let i = word.length - 1; i >= 0; i--) {
    if (vowels.includes(word[i])) { lv = word[i]; break; }
  }
  const back = "aıou".includes(lv);
  const hard = "pçtkfhsş".includes(word[word.length - 1]);
  return timeStr + "'" + (hard ? "t" : "d") + (back ? "a" : "e");
}

function tAdd(h, m, add) {
  let tot = ((h * 60 + m + add) % 1440 + 1440) % 1440;
  return { h: Math.floor(tot / 60), m: tot % 60 };
}
function tFmt(h, m) { return h + ":" + String(m).padStart(2, "0"); }

/* Spoken time. h = 1..12 (12-hour clock), m = multiple of 5. */
function timeWords(h, m, lang) {
  const cur = h % 12, nxt = (h + 1) % 12;
  if (lang === "tr") {
    const A = TR_HOUR_ACC[cur], D = TR_HOUR_DAT[nxt];
    switch (m) {
      case 0:  return "saat " + TR_HOUR[cur];
      case 5:  return A + " beş geçe";
      case 10: return A + " on geçe";
      case 15: return A + " çeyrek geçe";
      case 20: return A + " yirmi geçe";
      case 25: return A + " yirmi beş geçe";
      case 30: return TR_HOUR[cur] + " buçuk";
      case 35: return D + " yirmi beş kala";
      case 40: return D + " yirmi kala";
      case 45: return D + " çeyrek kala";
      case 50: return D + " on kala";
      case 55: return D + " beş kala";
    }
  }
  const W = HOUR_WORDS[lang] || HOUR_WORDS.nl;
  if (lang === "en") {
    switch (m) {
      case 0:  return W[cur] + " o'clock";
      case 5:  return "five past " + W[cur];
      case 10: return "ten past " + W[cur];
      case 15: return "quarter past " + W[cur];
      case 20: return "twenty past " + W[cur];
      case 25: return "twenty-five past " + W[cur];
      case 30: return "half past " + W[cur];
      case 35: return "twenty-five to " + W[nxt];
      case 40: return "twenty to " + W[nxt];
      case 45: return "quarter to " + W[nxt];
      case 50: return "ten to " + W[nxt];
      case 55: return "five to " + W[nxt];
    }
  }
  switch (m) {                                   // nl
    case 0:  return W[cur] + " uur";
    case 5:  return "vijf over " + W[cur];
    case 10: return "tien over " + W[cur];
    case 15: return "kwart over " + W[cur];
    case 20: return "tien voor half " + W[nxt];
    case 25: return "vijf voor half " + W[nxt];
    case 30: return "half " + W[nxt];
    case 35: return "vijf over half " + W[nxt];
    case 40: return "tien over half " + W[nxt];
    case 45: return "kwart voor " + W[nxt];
    case 50: return "tien voor " + W[nxt];
    case 55: return "vijf voor " + W[nxt];
  }
  return tFmt(h, m);
}

/* Question engine: builds a task (list of questions) from templates.
   Mix per task: ~70% main category of the day, ~20% mixed (prefers templates
   the child got wrong recently), ~10% surprise format. */

const Engine = {

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  /* Build the 4 answer options (1 correct + 3 plausible mistakes) */
  buildOptions(gen) {
    if (gen.textCorrect) {
      const seen = new Set([gen.textCorrect]);
      const picked = [];
      for (const w of gen.textWrongs) {
        if (picked.length >= 3) break;
        if (!seen.has(w)) { seen.add(w); picked.push(w); }
      }
      const opts = this.shuffle([gen.textCorrect, ...picked]);
      return { options: opts, answerIdx: opts.indexOf(gen.textCorrect) };
    }
    const ans = gen.answer;
    const set = new Set([ans]);
    const out = [];
    const candidates = (gen.wrongs || []).concat([ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans + 5]);
    for (const w of candidates) {
      if (out.length >= 3) break;
      const v = Math.round(w);
      if (v > 0 && !set.has(v)) { set.add(v); out.push(v); }
    }
    const unit = gen.unit || "";
    const all = this.shuffle([ans, ...out]).map(v => unit + v);
    return { options: all, answerIdx: all.indexOf(unit + ans) };
  },

  /* What makes a som that som: which template, which phrasing, which numbers.
     Names and objects are deliberately left out — the same sum with another
     child's name in front of it is the same sum, and asking it again would be
     asking the same question. Kept as a short fingerprint rather than the whole
     thing, because this list is carried between devices. */
  sig(q) {
    const s = q.tplId + "|" + q.variantIdx + "|" + JSON.stringify(q.vars);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  },

  /* A som out of this template that has never been asked before — or nothing,
     when the template has no new som left to give at this level. */
  freshFrom(tpl, level, seen, taken) {
    for (let i = 0; i < 40; i++) {
      const q = this.makeQuestion(tpl, level);
      const s = this.sig(q);
      if (!seen.has(s) && !taken.has(s)) { taken.add(s); return q; }
    }
    return null;
  },

  /* Pick a template of a category, avoiding ones used in the last 2 days when
     possible — and never one the parent has switched off, unless switching
     them off has left the category with nothing at all, in which case the
     opdracht wins: a som the parent dislikes beats no som to ask. */
  pickTemplate(cat, data, usedInTask) {
    // Redactiesommen never ask with comma numbers (1,50 · 2,50): always dropped,
    // even when the parent's rules would otherwise leave nothing
    const noKomma = tp => !Traits.of(tp).includes("komma");
    let pool = Rules.allowedIn(data, cat).filter(noKomma);
    if (!pool.length) {
      pool = TEMPLATES.filter(tp => tp.cat === cat && noKomma(tp));
      console.log(`[Oefensommen] alles uitgezet in "${cat}" — de regels zijn hier even opzij gezet`);
    }
    const today = new Date();
    const fresh = pool.filter(tp => {
      if (usedInTask.includes(tp.id)) return false;
      const last = data.recentTpl[tp.id];
      if (!last) return true;
      const diff = (today - new Date(last)) / 86400000;
      return diff >= 2;
    });
    const notInTask = pool.filter(tp => !usedInTask.includes(tp.id));
    const from = fresh.length ? fresh : (notInTask.length ? notInTask : pool);
    return from[Math.floor(Math.random() * from.length)];
  },

  makeQuestion(tpl, level) {
    const variantIdx = Math.floor(Math.random() * tpl.variants.length);
    const gen = tpl.gen(level, variantIdx);
    const { options, answerIdx } = this.buildOptions(gen);
    const name = NAMES[Math.floor(Math.random() * NAMES.length)];
    let name2 = name;
    while (name2.n === name.n) name2 = NAMES[Math.floor(Math.random() * NAMES.length)];
    const obj = tpl.objects ? tpl.objects[Math.floor(Math.random() * tpl.objects.length)] : null;
    let obj2 = null;
    if (tpl.objects2) {
      obj2 = tpl.objects2[Math.floor(Math.random() * tpl.objects2.length)];
      while (tpl.objects2.length > 1 && obj2 === obj) obj2 = tpl.objects2[Math.floor(Math.random() * tpl.objects2.length)];
    }
    return {
      tplId: tpl.id, cat: tpl.cat, variantIdx,
      vars: gen.vars, name, name2, obj, obj2,
      options, answerIdx,
      chosen: null, correctFirst: null
    };
  },

  /* Fill a template string with everything this som knows: names, pronouns,
     objects, the spoken clock time, and whatever numbers `vars` carries.
     Shared by the question text and the uitleg under a som that went wrong. */
  _render(s, q, lang, vars) {
    const pron = {
      nl: { cap: q.name.g === "f" ? "Zij" : "Hij", low: q.name.g === "f" ? "zij" : "hij" },
      en: { cap: q.name.g === "f" ? "She" : "He", low: q.name.g === "f" ? "she" : "he" },
      tr: { cap: "O", low: "o" }
    }[lang] || { cap: "?", low: "?" };
    // Turkish name + clock-time suffixes (only appear in tr phrasings)
    if (lang === "tr") {
      s = s.replace(/\{name_(in|de|e|i)\}/g, (_, t) => trEk(q.name.n, t));
      s = s.replace(/\{name2_(in|de|e|i)\}/g, (_, t) => trEk(q.name2.n, t));
      s = s.replace(/\{(t2?)_de\}/g, (_, k) => trTimeLoc(vars[k]));
    }
    s = s.replace(/\{name2\}/g, q.name2.n).replace(/\{name\}/g, q.name.n);
    s = s.replace(/\{Hij\}|\{He\}/g, pron.cap).replace(/\{hij\}|\{he\}/g, pron.low);
    // spoken clock time, rendered per language ({_h} = 1..12, {_m} = minutes)
    if (q.vars && q.vars._h !== undefined) {
      s = s.replace(/\{klok\}/g, timeWords(q.vars._h, q.vars._m, lang));
    }
    // A time the question ASKS for rather than shows. Kept apart from {klok}
    // on purpose: _h draws a dial in the prompt, and a question whose answers
    // are dials must not hand the answer over in its own sentence.
    if (q.vars && q.vars._qh !== undefined) {
      s = s.replace(/\{tijd\}/g, timeWords(q.vars._qh, q.vars._qm, lang));
    }
    const cap = w => w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    if (q.obj2) { const w = q.obj2[lang] || q.obj2.nl; s = s.replace(/\{Obj2\}/g, cap(w)).replace(/\{obj2\}/g, w); }
    if (q.obj) { const w = q.obj[lang] || q.obj.nl; s = s.replace(/\{Obj\}/g, cap(w)).replace(/\{obj\}/g, w); }
    for (const k in vars) s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
    return s;
  },

  /* Render question text in the current language */
  text(q, lang) {
    const tpl = TEMPLATES.find(tp => tp.id === q.tplId);
    // A round can be parked for days, and a soort som can be renamed or
    // retired under it in the meantime. Every other reader of a stored som
    // already tolerates that; this one is the last.
    if (!tpl || !tpl.variants[q.variantIdx]) return t("som_gone");
    const s = tpl.variants[q.variantIdx][lang] || tpl.variants[q.variantIdx].nl;
    return this._render(s, q, lang, q.vars);
  },

  /* One short paragraph on HOW this som is solved, with its own numbers.
     Shown when the second chance on the report card also went wrong. */
  explain(q, lang) {
    let e = (typeof EXPLAIN !== "undefined") ? EXPLAIN[q.tplId] : null;
    if (Array.isArray(e)) e = e[q.variantIdx] || e[0];
    if (!e) return "";
    const extra = e.v ? e.v(q.vars, q) : {};
    const vars = Object.assign({}, q.vars, extra, { ans: q.options[q.answerIdx] });
    return this._render(e[lang] || e.nl, q, lang, vars);
  },

  /* Build a full task of n questions */
  buildTask(n, data) {
    const dayIdx = Math.floor(new Date() / 86400000);
    const mainCat = CATS[dayIdx % CATS.length];
    const nMain = Math.round(n * 0.7);
    const nSurprise = Math.max(1, Math.round(n * 0.1));
    const nMixed = n - nMain - nSurprise;

    const usedInTask = [];
    const questions = [];
    const seen = new Set(data.seen || []);   // every som already asked
    // an opdracht that was left half done is still lying there with sommen the
    // child has not seen yet; those are not "asked", but they must not be
    // handed out twice either
    // sommen dealt into a round that is still open are not "asked" yet, but
    // they must not be handed out twice either — whichever door holds them
    for (const a of Object.values(allActives())) {
      if (!a || a.date !== todayStr() || !a.questions) continue;
      a.questions.forEach(q => seen.add(this.sig(q)));
      (a.pool || []).forEach(q => seen.add(this.sig(q)));
    }
    const taken = new Set();                 // the ones picked just now
    let repeats = 0;

    const fromTpl = (tpl) => this.freshFrom(tpl, this.levelFor(tpl, data), seen, taken);

    // every category carries its own level, so being good at tables does not
    // make the clock questions harder
    const add = (cat) => {
      let tpl = null, q = null;
      const tried = [];
      // a template can run out of sommen it has not asked before at this level,
      // so look in its neighbours before giving up on the category
      for (let k = 0; k < 8 && !q; k++) {
        tpl = this.pickTemplate(cat, data, usedInTask.concat(tried));
        tried.push(tpl.id);
        q = fromTpl(tpl);
      }
      if (!q) {
        // Nothing new left anywhere in this category. A som asked long ago is
        // better than an opdracht that comes up short — but twice in the SAME
        // opdracht is never acceptable, so keep drawing until it is at least
        // not one of today's.
        const level = this.levelFor(tpl, data);
        for (let i = 0; i < 200; i++) {
          q = this.makeQuestion(tpl, level);
          if (!taken.has(this.sig(q))) break;
        }
        taken.add(this.sig(q));
        repeats++;
      }
      usedInTask.push(tpl.id);
      questions.push(q);
    };

    for (let i = 0; i < nMain; i++) add(mainCat);

    // The rest of the opdracht: a soort that went wrong recently if there is
    // one, otherwise any other soort. Two of these slots used to be reserved
    // for the clock, from the days when the clock had nowhere else to be —
    // it has a door of its own now, ten questions of it every day, so they
    // have gone back to the stories.
    const otherCats = CATS.filter(c => c !== mainCat);
    for (let i = 0; i < nMixed; i++) {
      // The repeat pool remembers every soort that went wrong, the clock
      // included — and the clock has its own door now, so a dial fetched back
      // here would land in the middle of the stories, which is the whole
      // thing this round was moved away from.
      const wrongId = data.wrongTpl[i];
      const wrongTpl = wrongId && TEMPLATES.find(tp => tp.id === wrongId && tp.cat !== "verrassing" &&
                                                       tp.cat !== "klok" && !tp.face &&
                                                       Rules.allows(data, tp));
      const q = wrongTpl && fromTpl(wrongTpl);
      if (q) {
        usedInTask.push(wrongTpl.id);
        questions.push(q);
      } else {
        add(otherCats[Math.floor(Math.random() * otherCats.length)]);
      }
    }

    for (let i = 0; i < nSurprise; i++) add("verrassing");

    // Which templates were used is remembered here, but NOT the sommen. A som
    // counts as asked when the child has actually seen it — see remember()
    // below. Writing all twenty down now would burn the ones an opdracht that
    // is broken off halfway never got round to showing.
    const today = todayStr();
    usedInTask.forEach(id => { data.recentTpl[id] = today; });
    if (repeats) console.log(`[Oefensommen] ${repeats} som(men) waren op: niets nieuws meer in die soort`);
    Store.save(data);

    return this.shuffle(questions);
  },

  /* How hard a som is built. There is no ladder any more: groep 5 midden is
     groep 5 midden every day, and the only hand on it is the parent's verdict
     on that particular soort som. BASE sits high on purpose — the school's own
     werkbladen are the floor here, not the ceiling. */
  BASE: 4,

  levelFor(tpl, data) {
    return Math.max(0, Math.min(5, this.BASE + Tuning.of(data, tpl.id)));
  },

  /* The clock door. Mostly dials, because reading one is what this door is
     for — and a few of the clock stories behind it as well. Telling the time
     and working with it are the same skill asked two ways, and they belong
     together rather than scattered through the sommen, which is where the
     stories used to sit.

     The two halves are drawn differently on purpose. A dial is not spoilt by
     coming round again — reading 9:45 a second time is practice — so only
     this round's own draws are avoided. A story is spoilt, so it carries the
     whole history with it, exactly as it did among the sommen. */
  FACES_OF_TEN: 7,

  buildFaceTask(n, data) {
    const live = tp => Rules.allows(data, tp);
    const isWord = tp => !tp.face && tp.cat === "klok";
    const faces = TEMPLATES.filter(tp => tp.face);
    const words = TEMPLATES.filter(isWord);
    const useF = faces.filter(live).length ? faces.filter(live) : faces;
    const useW = words.filter(live).length ? words.filter(live) : words;

    const nWord = useW.length ? Math.max(0, Math.min(n, n - this.FACES_OF_TEN)) : 0;
    const seenFace = new Set();
    const seenWord = new Set(data.seen || []);
    const taken = new Set();

    const draw = (tpl, seen) => {
      let q = this.freshFrom(tpl, this.levelFor(tpl, data), seen, taken);
      if (!q) {                         // nothing new at this level: allow a repeat
        for (let k = 0; k < 200; k++) {
          q = this.makeQuestion(tpl, this.levelFor(tpl, data));
          if (!taken.has(this.sig(q))) break;
        }
        taken.add(this.sig(q));
      }
      return q;
    };

    const out = [];
    for (let i = 0; i < n - nWord; i++) out.push(draw(useF[i % useF.length], seenFace));
    const order = this.shuffle(useW.slice());
    for (let i = 0; i < nWord; i++) out.push(draw(order[i % order.length], seenWord));

    const today = todayStr();
    useF.concat(nWord ? order : []).forEach(tp => { data.recentTpl[tp.id] = today; });
    Store.save(data);
    return this.shuffle(out);
  },

  /* The redactiesommen.nl door: ten questions from the site's own bank, Groep 5
     Midden and Eind mixed, spread over the soorten the site asks, and never one
     this child has seen before (until the bank runs dry). */
  buildRsnlTask(n, data) {
    const live = TEMPLATES.filter(tp => tp.rsnl && Rules.allows(data, tp));
    const all = live.length ? live : TEMPLATES.filter(tp => tp.rsnl);
    const seen = new Set(data.seen || []);
    const fresh = tp => !seen.has(this.sig({ tplId: tp.id, variantIdx: 0, vars: { i: tp.rsnl.i } }));
    let pool = all.filter(fresh);
    if (pool.length < n) pool = all;
    // alternate the two niveaus, and rotate through the soorten within each
    const by = lv => this.shuffle(pool.filter(tp => tp.rsnl.lv === lv));
    const take = lv => {
      const list = by(lv), used = new Set(), out = [];
      while (list.length) {
        const k = list.findIndex(tp => !used.has(tp.rsnl.cat));
        if (k < 0) used.clear(); else { used.add(list[k].rsnl.cat); out.push(list.splice(k, 1)[0]); }
      }
      return out;
    };
    const m = take("m"), e = take("e"), picked = [];
    while (picked.length < n && (m.length || e.length)) {
      if (e.length && (picked.length % 2 || !m.length)) picked.push(e.shift());
      else if (m.length) picked.push(m.shift());
    }
    const today = todayStr();
    picked.forEach(tp => { data.recentTpl[tp.id] = today; });
    Store.save(data);
    return this.shuffle(picked.map(tp => this.makeQuestion(tp, 0)));
  },

  /* One fresh som of a category at the working level — used to slip a
     couple of winnable sommen in right after a fout. avoid = the sigs already
     in this opdracht, so the swap cannot create a duplicate. */
  oneFrom(cat, data, avoid) {
    const seen = new Set([...(data.seen || []), ...avoid]);
    const taken = new Set();
    const tried = [];
    for (let k = 0; k < 8; k++) {
      const tpl = this.pickTemplate(cat, data, tried);
      tried.push(tpl.id);
      const q = this.freshFrom(tpl, this.levelFor(tpl, data), seen, taken);
      if (q) return q;
    }
    return null;
  },

  /* The same som slot, dealt again at the working level. Used when the
     reserve sommen finally come into play: they were built before the parent's
     verdict may have moved that soort som. */
  refresh(q, data, avoid) {
    const tpl = TEMPLATES.find(tp => tp.id === q.tplId);
    if (!tpl) return q;
    const seen = new Set([...(data.seen || []), ...avoid]);
    return this.freshFrom(tpl, this.levelFor(tpl, data), seen, new Set()) || q;
  },

  /* One line that helps the som be UNDERSTOOD — which operation and why —
     without giving the answer away. */
  hint(q, lang) {
    let h = (typeof HINTS !== "undefined") ? HINTS[q.tplId] : null;
    if (Array.isArray(h)) h = h[q.variantIdx] || h[0];
    if (!h) return "";
    return this._render(h[lang] || h.nl, q, lang, q.vars);
  },

  /* This som has now been in front of the child, so it is asked and will never
     come round again. Returns true when it was not already written down. */
  remember(data, q) {
    // A dial is not spoilt by coming round again — reading 9:45 a second time
    // is practice, not a repeat — so clock faces are never written into the
    // seen list, and the list stays what it is for: the stories.
    const tpl = TEMPLATES.find(tp => tp.id === q.tplId);
    if (tpl && tpl.face) return false;
    const s = this.sig(q);
    if (!data.seen) data.seen = [];
    if (data.seen.indexOf(s) !== -1) return false;
    data.seen.push(s);
    if (data.seen.length > Store.SEEN_MAX) {
      data.seen = data.seen.slice(-Store.SEEN_MAX);
    }
    return true;
  }
};
