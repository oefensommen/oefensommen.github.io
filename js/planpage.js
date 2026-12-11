/* ---------- planning: the page ----------

   Opened from the home screen, under the rapport button. One week is shown side
   by side, Monday to Sunday; the arrows go to the next week (plan ahead) or back.

   - Tap a day to select it: the form on the right adds to that day.
   - Drag an activity to put it earlier or later in its day, or onto another
     day of the week on screen (today and later days; days that have passed are
     closed).
   - Tap an activity of TODAY when it is done: it turns green with a check.
     An activity that is not done when its day has passed turns red.

   Stored in data.plan["YYYY-MM-DD"] = [ {id, subj, min, score, done?} ] on the
   child's record, so the parent sees the same weeks. The parent only reads. */

const PLAN_SUBJECTS = [
  { key: "redactie", name: "Redactiesommen",     icon: "🧮", tint: "#e8eefe", ink: "#3b6ef6" },
  { key: "begrip",   name: "Begripenlezen",      icon: "📖", tint: "#e3f5f2", ink: "#119a86" },
  { key: "spelling", name: "Spelling & Grammar", icon: "✏️", tint: "#fdf3dd", ink: "#d98a00" },
  { key: "lezen",    name: "Lezen",              icon: "📚", tint: "#fdeced", ink: "#e0484d" },
  { key: "tim",      name: "Tim Odev",           icon: "🧠", tint: "#f1e9ff", ink: "#8b5cf6" },
  { key: "oyun",     name: "Oyun",               icon: "🎮", tint: "#e4f6ec", ink: "#1f9d57" }
];
const PLAN_MINUTES = [15, 30, 45, 60];
const PLAN_SCORES = [70, 80, 90];

const PLAN_ICON = {
  done:   `<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#1f9d57"/><path d="M5.5 10.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  missed: `<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#e0484d"/><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  todo:   `<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="#fff" stroke="#b6c0d6" stroke-width="1.8"/></svg>`
};
const PLAN_BTN = {
  done: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  fail: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`,
  del:  `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>`
};
const PLAN_LABEL = { done: "Gelukt", missed: "Niet gelukt", todo: "Te doen" };

const planDraft = { subj: PLAN_SUBJECTS[0].key, min: 30, score: 80 };
let planSel = null;                       // the day the form adds to
let planWeek = 0;                         // 0 = this week, 1 = next week, -1 = last week
let planDidDrag = false;                  // a drag just ended: swallow the click that follows

function planSubject(key) {
  return PLAN_SUBJECTS.find(s => s.key === key) || { name: key, icon: "•", tint: "#eef1f6", ink: "#3b6ef6" };
}

function planOf(ds) {
  return (data.plan || {})[ds] || [];
}

function planSave(ds, list) {
  data.plan = data.plan || {};
  data.plan[ds] = list;
  Store.save(data);
}

/* the child may change today and the days after it; the parent never */
function planEditable(ds) {
  return !Store.isParent() && ds >= todayStr();
}

/* done / missed (the day has passed and it was not done) / todo */
function planState(it, ds) {
  if (it.res === "fail") return "missed";
  if (it.res === "done" || it.done) return "done";
  return ds < todayStr() ? "missed" : "todo";
}

function planLoc() {
  return LANG === "en" ? "en-GB" : LANG === "tr" ? "tr-TR" : "nl-NL";
}

/* the full weekday name of a date string, capitalised: Vrijdag */
function planWeekday(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  const w = new Date(y, m - 1, d).toLocaleDateString(planLoc(), { weekday: "long" });
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function planMonday() {
  return shiftDay(todayStr(), -((new Date().getDay() + 6) % 7) + planWeek * 7);
}

function openPlanning() {
  planWeek = 0;
  planSel = todayStr();
  renderPlanning();
  show("screen-planning");
}

function renderPlanning() {
  const monday = planMonday();
  const sunday = shiftDay(monday, 6);
  if (!planSel || planSel < monday || planSel > sunday) {
    const today = todayStr();
    planSel = (today >= monday && today <= sunday) ? today : monday;
  }
  $("pl-heading").textContent = planRangeLabel(monday, sunday);
  $("pl-body").innerHTML = planLayoutHTML(monday);
  wirePlanBody();
}

function planRangeLabel(a, b) {
  const [, ma, da] = a.split("-").map(Number);
  const [, mb, db] = b.split("-").map(Number);
  const months = t("months");
  return `${da} ${months[ma - 1]} – ${db} ${months[mb - 1]}`;
}

function planWeekName() {
  return planWeek === 0 ? "Deze week" : planWeek === 1 ? "Volgende week" : planWeek === -1 ? "Vorige week"
       : planWeek > 0 ? `Over ${planWeek} weken` : `${-planWeek} weken geleden`;
}

function planLayoutHTML(monday) {
  const today = todayStr();
  const months = t("months");
  const cols = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const ds = shiftDay(monday, i);
    const [, m, d] = ds.split("-").map(Number);
    const isSel = ds === planSel;
    const editable = planEditable(ds);
    const list = planOf(ds);
    const done = list.filter(it => planState(it, ds) === "done").length;
    const items = list.length
      ? list.map(it => planItemHTML(it, ds)).join("")
      : `<span class="pl-none">${editable ? "Nog niets" : "—"}</span>`;
    return `<div class="pl-row${isSel ? " sel" : ""}${ds === today ? " today" : ""}${ds < today ? " past" : ""}"
        data-day="${ds}" data-editable="${editable ? 1 : 0}" role="button" tabindex="0" aria-pressed="${isSel}">
      <span class="pl-date">
        <span class="pl-wd">${esc(planWeekday(ds))}</span>
        <span class="pl-dn">${d}</span>
        <span class="pl-mo">${esc(months[m - 1])}</span>
      </span>
      <span class="pl-slot">
        <span class="pl-items">${items}</span>
        <span class="pl-count">${list.length ? `${done}/${list.length} voltooid` : ""}</span>
      </span>
    </div>`;
  }).join("");

  const selEditable = planEditable(planSel);
  const form = selEditable ? planFormHTML(planSel) : "";
  const hint = Store.isParent() ? "Alleen bekijken" : "Markeer vandaag: ✓ gelukt · ✕ niet gelukt";
  return `<div class="pl-layout${selEditable ? "" : " readonly"}">
    <section class="pl-card pl-week" aria-label="${esc(planWeekName())}">
      <div class="pl-cardhead">
        <div class="pl-nav">
          <button type="button" class="pl-wk" data-w="-1" aria-label="Vorige week">‹</button>
          <h3>${esc(planWeekName())}</h3>
          <button type="button" class="pl-wk" data-w="1" aria-label="Volgende week">›</button>
          ${planWeek !== 0 ? `<button type="button" class="pl-wk now" data-w="0">Deze week</button>` : ""}
        </div>
        <span class="pl-progress">${hint}</span>
      </div>
      <div class="pl-grid">${cols}</div>
    </section>
    ${form}
  </div>`;
}

function planItemHTML(it, ds) {
  const s = planSubject(it.subj);
  const st = planState(it, ds);
  const editable = planEditable(ds);
  const mark = !Store.isParent() && ds === todayStr();      // gelukt / niet gelukt can be set on the day itself
  const btn = (act, cls, label, active, enabled) =>
    `<button type="button" class="pl-act ${cls}${active ? " on" : ""}" data-act="${act}" data-id="${esc(it.id)}"
       aria-label="${label}" title="${label}" aria-pressed="${active}"${enabled ? "" : " disabled"}>${PLAN_BTN[act === "done" ? "done" : act === "fail" ? "fail" : "del"]}</button>`;
  return `<span class="pl-item st-${st}" data-id="${esc(it.id)}" data-day="${ds}" data-editable="${editable ? 1 : 0}"
      style="--tint:${s.tint};--bar:${s.ink}">
    <span class="pl-name">${esc(s.name)}</span>
    <span class="pl-facts"><span class="pl-fact">⏱ ${it.min} min</span><span class="pl-fact">🎯 ${it.score}%</span></span>
    <span class="pl-foot">
      ${btn("done", "ok", "Gelukt", st === "done", mark)}
      ${btn("fail", "no", "Niet gelukt", st === "missed", mark)}
      ${btn("del", "rm", "Verwijderen", false, editable)}
    </span>
  </span>`;
}

function planFormHTML(ds) {
  const [, m, d] = ds.split("-").map(Number);
  const wd = planWeekday(ds);
  const heading = `Nieuwe activiteit<small>${esc(wd)} ${d} ${esc(t("months")[m - 1])}</small>`;
  return `<aside class="pl-card pl-form">
    <h3>${heading}</h3>
    <label class="pl-field">
      <span class="pl-label">Vak</span>
      <select id="pl-subj" class="pl-select">
        ${PLAN_SUBJECTS.map(s => `<option value="${s.key}"${s.key === planDraft.subj ? " selected" : ""}>${s.icon}  ${esc(s.name)}</option>`).join("")}
      </select>
    </label>
    <div class="pl-field">
      <span class="pl-label">Hoe lang</span>
      <div class="pl-seg" data-group="min">${PLAN_MINUTES.map(v =>
        `<button type="button" data-val="${v}" class="${v === planDraft.min ? "on" : ""}">${v}<small>min</small></button>`).join("")}</div>
    </div>
    <div class="pl-field">
      <span class="pl-label">Minimum score</span>
      <div class="pl-seg" data-group="score">${PLAN_SCORES.map(v =>
        `<button type="button" data-val="${v}" class="${v === planDraft.score ? "on" : ""}">${v}<small>%</small></button>`).join("")}</div>
    </div>
    <button id="pl-add" class="pl-add" type="button">Toevoegen aan ${esc(wd.toLowerCase())}</button>
  </aside>`;
}

/* move one activity to a place in a day: `index` counts the activities of the
   target day without the one being moved */
function planMove(id, fromDay, toDay, index) {
  const from = planOf(fromDay).slice();
  const pos = from.findIndex(x => x.id === id);
  if (pos < 0) return;
  const [it] = from.splice(pos, 1);
  if (fromDay === toDay) {
    from.splice(index, 0, it);
    planSave(fromDay, from);
  } else {
    delete it.done; delete it.res;               // another day, a fresh start
    const to = planOf(toDay).slice();
    to.splice(Math.min(index, to.length), 0, it);
    planSave(fromDay, from);
    planSave(toDay, to);
  }
  planSel = toDay;
}

function wirePlanBody() {
  const body = $("pl-body");

  /* week arrows */
  body.querySelectorAll(".pl-wk").forEach(b => b.addEventListener("click", () => {
    const w = +b.dataset.w;
    planWeek = w === 0 ? 0 : planWeek + w;
    planSel = null;
    renderPlanning();
  }));

  /* tap a day to select it */
  body.querySelectorAll(".pl-row").forEach(r => {
    const pick = () => { if (planDidDrag) return; planSel = r.dataset.day; renderPlanning(); };
    r.addEventListener("click", pick);
    r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  });

  body.querySelectorAll(".pl-seg").forEach(group => {
    const key = group.dataset.group === "min" ? "min" : "score";
    group.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      group.querySelectorAll("button").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      planDraft[key] = +b.dataset.val;
    }));
  });

  const subj = body.querySelector("#pl-subj");
  if (subj) subj.addEventListener("change", () => { planDraft.subj = subj.value; });

  const add = body.querySelector("#pl-add");
  if (add) add.addEventListener("click", () => {
    const ds = planSel;
    const list = planOf(ds).slice();
    list.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      subj: subj ? subj.value : planDraft.subj,
      min: planDraft.min,
      score: planDraft.score
    });
    planSave(ds, list);
    renderPlanning();
  });

  /* the three buttons of a card: gelukt, niet gelukt, verwijderen */
  body.querySelectorAll(".pl-act").forEach(b => {
    b.addEventListener("pointerdown", e => e.stopPropagation());     // not the start of a drag
    b.addEventListener("click", e => {
      e.stopPropagation();
      if (b.disabled) return;
      const ds = b.closest(".pl-item").dataset.day, id = b.dataset.id, act = b.dataset.act;
      let list = planOf(ds);
      if (act === "del") {
        list = list.filter(it => it.id !== id);
      } else {
        const want = act === "done" ? "done" : "fail";
        list = list.map(it => {
          if (it.id !== id) return it;
          const copy = Object.assign({}, it);
          const cur = it.res === "fail" ? "fail" : (it.res === "done" || it.done) ? "done" : "";
          delete copy.done; delete copy.res;
          if (cur !== want) copy.res = want;                         // the same button again clears it
          return copy;
        });
      }
      planSave(ds, list);
      renderPlanning();
    });
  });

  body.querySelectorAll('.pl-item[data-editable="1"]').forEach(item =>
    item.addEventListener("pointerdown", e => planStartDrag(e, item, body)));
}

/* Drag with pointer events, so a mouse and a finger do the same. The card follows
   the pointer, a dashed slot shows where it will land, and the day under the
   pointer lights up. Only today and later days take a drop. */
function planStartDrag(e, item, body) {
  if (e.button > 0) return;
  const startX = e.clientX, startY = e.clientY;
  const fromDay = item.dataset.day, id = item.dataset.id;
  const grid = body.querySelector(".pl-grid");
  let dragging = false, ghost = null, ph = null, target = null, dx = 0, dy = 0;

  const clearDrop = () => body.querySelectorAll(".pl-row.drop").forEach(r => r.classList.remove("drop"));

  const begin = () => {
    dragging = true;
    const r = item.getBoundingClientRect();
    dx = startX - r.left; dy = startY - r.top;
    ghost = item.cloneNode(true);
    ghost.classList.add("pl-ghost");
    ghost.style.width = r.width + "px";
    document.body.appendChild(ghost);
    ph = document.createElement("span");
    ph.className = "pl-ph";
    item.classList.add("pl-src");
    document.body.classList.add("pl-dragging");
  };

  const move = ev => {
    if (!dragging) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      begin();
    }
    ev.preventDefault();
    ghost.style.left = (ev.clientX - dx) + "px";
    ghost.style.top = (ev.clientY - dy) + "px";

    // keep the week in view while dragging towards its edges
    const gr = grid.getBoundingClientRect();
    if (grid.scrollWidth > grid.clientWidth) {
      if (ev.clientX < gr.left + 50) grid.scrollLeft -= 14;
      else if (ev.clientX > gr.right - 50) grid.scrollLeft += 14;
    }

    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const row = under && under.closest(".pl-row");
    clearDrop();
    if (!row || row.dataset.editable !== "1") { ph.remove(); target = null; return; }
    row.classList.add("drop");
    const box = row.querySelector(".pl-items");
    const others = [...box.querySelectorAll(".pl-item:not(.pl-src)")];
    const before = others.find(o => {
      const r = o.getBoundingClientRect();
      return ev.clientY < r.top + r.height / 2;
    });
    if (before) box.insertBefore(ph, before); else box.appendChild(ph);
    target = {
      day: row.dataset.day,
      index: others.filter(o => o.compareDocumentPosition(ph) & Node.DOCUMENT_POSITION_FOLLOWING).length
    };
  };

  const end = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", cancel);
    if (!dragging) return;
    document.body.classList.remove("pl-dragging");
    ghost.remove();
    planDidDrag = true;
    setTimeout(() => { planDidDrag = false; }, 60);
    if (target) planMove(id, fromDay, target.day, target.index);
    renderPlanning();
  };
  const cancel = () => { target = null; end(); };

  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", cancel);
}
