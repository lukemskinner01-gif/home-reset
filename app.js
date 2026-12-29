/* The screens. Reads from HomeReset.store, draws the page, handles taps. */
(function (HR) {
  "use strict";
  const main = document.getElementById("view");
  if (!HR || !HR.config || !HR.store) {
    main.innerHTML = '<div class="page"><section class="card"><h2>Something in config.js needs a fix</h2><p>There is probably a missing quote or comma from the last edit. Undo it and reopen the app. Your saved data is safe.</p></section></div>';
    return;
  }
  const { config: cfg, store, dates } = HR;
  const LABEL = { high: "High", medium: "Medium", low: "Low", active: "Active", soon: "Soon", whenever: "Whenever" };

  let tab = "today";
  let justChecked = null;      // key of the checkbox to animate on the next draw
  let openDays = null;         // days expanded on This Week
  let openWhenever = false;
  let historyShown = 30;

  /* ---------- Small helpers ---------- */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "checked") el.checked = true;
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
    return el;
  }
  function tick() {
    const t = document.createElement("span");
    t.className = "box";
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.2"/></svg>';
    return t;
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const longDate = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const clock = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  function checkRow({ key, name, detail, done, next, onchange }) {
    return h("label", { class: "check" + (done ? " done" : "") + (justChecked === key ? " pop" : "") },
      h("input", {
        type: "checkbox", id: key, checked: done,
        onchange: (e) => {
          // If midnight passed while the app was open, refresh instead of
          // ticking something on yesterday's list.
          if (store.rollover()) { draw(); return; }
          justChecked = e.target.checked ? key : null;
          onchange(e.target.checked);
          draw();
        }
      }),
      tick(),
      h("span", { class: "text" },
        h("span", { class: "name" }, name, next && h("span", { class: "next" }, "Start here")),
        detail && h("span", { class: "detail" }, detail)));
  }

  const header = (title, ...rest) => h("header", { class: "sign" }, h("div", { class: "frame" }, h("h1", {}, title), ...rest));

  /* ---------- Today ---------- */
  const visibleDaily = () => cfg.daily.filter((t) => t.essential || !store.state.lowEnergy);
  const todaysPlan = (now) => cfg.week[dates.dayName(now)];

  function overview(now) {
    const m = cfg.messages;
    const hour = now.getHours() + now.getMinutes() / 60;
    const low = store.state.lowEnergy;
    const left = visibleDaily().filter((t) => !store.state.daily.done[t.id]);
    const plan = todaysPlan(now);
    const late = hour >= cfg.hours.windDown || hour < cfg.hours.morning;
    const weekend = [0, 6].includes(now.getDay());
    if (!left.length) {
      if (low) return { title: m.essentialsDone, note: m.essentialsDoneNote };
      const choreLeft = plan.id && !plan.optional && !late && !store.isChoreDone(plan);
      return { title: m.dailyDone, note: choreLeft ? m.choreLeft + plan.title.toLowerCase() + "." : m.dailyDoneNote };
    }
    if (late) return { title: m.windDown, note: m.windDownNote };
    if (hour >= cfg.hours.evening) return { title: m.evening, note: m.startWith + left[0].name.toLowerCase() + ".", next: left[0].id };
    return { title: hour < 12 ? m.morning : m.afternoon, note: weekend ? m.weekend : m.beforeEvening };
  }

  function choreBody(chore) {
    if (!chore.steps) {
      return checkRow({
        key: `w-${chore.id}`, name: chore.title, detail: chore.detail, done: store.isStepDone(chore),
        onchange: (on) => store.toggleWeekly(chore.id, null, on)
      });
    }
    return chore.steps.map((s) => checkRow({
      key: `w-${chore.id}-${s.id}`, name: s.name, done: store.isStepDone(chore, s),
      onchange: (on) => store.toggleWeekly(chore.id, s.id, on)
    }));
  }
  const stepCount = (chore) => `${chore.steps.filter((s) => store.isStepDone(chore, s)).length} of ${chore.steps.length} steps`;

  function viewToday(now) {
    const { state } = store;
    const tasks = visibleDaily();
    const done = tasks.filter((t) => state.daily.done[t.id]).length;
    const o = overview(now);
    const plan = todaysPlan(now);
    const what = state.lowEnergy ? "essentials" : "daily tasks";

    return [
      h("header", { class: "sign" }, h("div", { class: "frame" },
        h("p", { class: "date" }, longDate(now)),
        h("h1", {}, o.title),
        h("p", { class: "note" }, o.note),
        h("div", { class: "pips", "aria-hidden": "true" }, tasks.map((_, i) => h("i", { class: i < done ? "on" : "" }))),
        h("p", { class: "count" }, `${done} of ${tasks.length} ${what} completed`))),
      h("div", { class: "page" },
        h("label", { class: "card switch" + (state.lowEnergy ? " on" : "") },
          h("span", { class: "text" },
            h("span", { class: "name" }, "Low-Energy Mode"),
            h("span", { class: "detail" }, state.lowEnergy ? cfg.lowEnergy.message : cfg.lowEnergy.hint)),
          h("input", {
            type: "checkbox", role: "switch", id: "low-energy", checked: state.lowEnergy,
            onchange: (e) => { store.rollover(); store.setLowEnergy(e.target.checked); draw(); }
          }),
          h("span", { class: "track" })),
        h("section", { class: "card" },
          h("div", { class: "head" }, h("h2", {}, state.lowEnergy ? "Just the essentials" : "Daily reset"),
            !state.lowEnergy && h("span", {}, cfg.dailyTarget)),
          tasks.map((t) => checkRow({
            key: `d-${t.id}`, name: t.name, detail: t.detail, done: !!state.daily.done[t.id], next: o.next === t.id,
            onchange: (on) => store.toggleDaily(t.id, on)
          }))),
        !state.lowEnergy && h("section", { class: "card" },
          h("div", { class: "head" }, h("h2", {}, plan.steps ? plan.title : "Today’s main chore"),
            plan.steps && h("span", {}, store.isChoreDone(plan) ? "All done" : stepCount(plan))),
          plan.id ? [plan.steps && h("p", { class: "lead" }, plan.detail), choreBody(plan)]
            : h("p", { class: "rest" }, plan.message)))
    ];
  }

  /* ---------- This Week ---------- */
  function viewWeek(now) {
    const start = dates.weekStart(now);
    const today = dates.dayName(now);
    if (!openDays) openDays = new Set([today]);
    const rows = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = dates.addDays(start, i);
      const name = dates.dayName(d);
      const plan = cfg.week[name];
      const open = openDays.has(name);
      const isToday = name === today;
      const done = plan.id && store.isChoreDone(plan);
      const started = plan.steps && plan.steps.some((s) => store.isStepDone(plan, s));
      return h("li", { class: "day" + (isToday ? " today" : "") },
        h("button", {
          class: "dayrow", id: `day-${name}`, "aria-expanded": String(open),
          onclick: () => { open ? openDays.delete(name) : openDays.add(name); draw(); }
        },
          h("span", { class: "when" }, h("b", {}, cap(name).slice(0, 3)), h("span", {}, String(d.getDate()))),
          h("span", { class: "text" },
            h("span", { class: "name" }, plan.title),
            isToday && h("span", { class: "detail" }, "Today")),
          (done || started) && h("span", { class: "state" }, done ? "Done" : stepCount(plan)),
          h("span", { class: "chev", "aria-hidden": "true" })),
        open && h("div", { class: "daybody" },
          plan.id ? [plan.steps && h("p", { class: "lead" }, plan.detail), choreBody(plan)]
            : h("p", { class: "rest" }, plan.message)));
    });
    return [
      header("This week", h("p", { class: "note" }, "Swap days if you need to. Nothing carries over.")),
      h("div", { class: "page" },
        h("ul", { class: "card days" }, rows),
        h("section", { class: "card" },
          h("div", { class: "head" }, h("h2", {}, "Evening rhythm")),
          h("dl", { class: "rhythm" }, cfg.rhythm.map((r) => h("div", {}, h("dt", {}, r.time), h("dd", {}, r.what)))),
          h("p", { class: "lead" }, cfg.rhythmNote)))
    ];
  }

  /* ---------- Honey-Do ---------- */
  function projectRow(p) {
    const key = `p-${p.id}`;
    const done = !!p.completedAt;
    return h("li", { class: "project" + (done ? " done" : "") + (justChecked === key ? " pop" : "") },
      h("label", { class: "tapbox" },
        h("input", {
          type: "checkbox", id: key, checked: done, "aria-label": `${p.name}, finished`,
          onchange: (e) => {
            justChecked = e.target.checked ? key : null;
            store.completeProject(p.id, e.target.checked);
            draw();
            if (p.completedAt) toast(`Finished: ${p.name}`);
          }
        }), tick()),
      done
        ? [h("span", { class: "text" }, h("span", { class: "name" }, p.name),
            h("span", { class: "detail" }, "Finished " + new Date(p.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }))),
          h("button", { class: "quiet", id: `rm-${p.id}`, "aria-label": `Remove ${p.name}`, onclick: () => remove(p.id) }, "Remove")]
        : h("button", { class: "text open", id: `ed-${p.id}`, "aria-label": `Edit ${p.name}`, onclick: () => openEditor(p) },
            h("span", { class: "text" }, h("span", { class: "name" }, p.name),
              h("span", { class: "detail" }, `${LABEL[p.priority]} priority`)),
            h("span", { class: "chev side", "aria-hidden": "true" })));
  }

  function remove(id) {
    const name = store.findProject(id).name;
    const undo = store.removeProject(id);
    draw();
    toast(`Removed: ${name}`, () => { undo(); draw(); });
  }

  function viewProjects() {
    const byPriority = (a, b) => store.PRIORITIES.indexOf(a.priority) - store.PRIORITIES.indexOf(b.priority);
    const open = store.state.projects.filter((p) => !p.completedAt);
    const group = (s) => open.filter((p) => p.status === s).sort(byPriority);
    const finished = store.state.projects.filter((p) => p.completedAt).sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1));
    const [active, soon, whenever] = store.STATUSES.map(group);
    const list = (items, empty) => items.length ? h("ul", {}, items.map(projectRow)) : h("p", { class: "rest" }, empty);
    return [
      header("Honey-Do", h("p", { class: "note" }, `Written down, so you don’t have to carry it. Keep ${cfg.maxActiveProjects} or fewer active.`)),
      h("div", { class: "page" },
        h("button", { class: "primary", id: "add-project", onclick: () => openEditor(null) }, "Add a project"),
        h("section", { class: "card" }, h("div", { class: "head" }, h("h2", {}, "Active")),
          list(active, "Nothing active. That’s fine.")),
        h("section", { class: "card" }, h("div", { class: "head" }, h("h2", {}, "Soon")),
          list(soon, "Nothing lined up.")),
        whenever.length > 0 && h("section", { class: "card fold" },
          h("button", { class: "head", id: "fold-whenever", "aria-expanded": String(openWhenever), onclick: () => { openWhenever = !openWhenever; draw(); } },
            h("h2", {}, "Whenever"), h("span", {}, String(whenever.length)), h("span", { class: "chev", "aria-hidden": "true" })),
          openWhenever && list(whenever)),
        finished.length > 0 && h("section", { class: "card" }, h("div", { class: "head" }, h("h2", {}, "Finished")), list(finished)))
    ];
  }

  /* ---------- Project editor ---------- */
  const dialog = document.getElementById("editor");
  function choice(name, values, current) {
    return h("div", { class: "choice" }, values.map((v) => h("label", {},
      h("input", { type: "radio", name, value: v, id: `${name}-${v}`, checked: v === current }), h("span", {}, LABEL[v]))));
  }
  function openEditor(p) {
    const swap = h("div", { class: "swap", role: "alert" });
    const form = h("form", {
      onsubmit: (e) => {
        e.preventDefault();
        const data = new FormData(form);
        const name = String(data.get("name")).trim();
        if (!name) { form.elements.name.focus(); return; }
        const project = { id: p && p.id, name, priority: data.get("priority"), status: data.get("status") };
        if (store.saveProject(project)) { dialog.close(); draw(); return; }
        // Already at the active limit: offer to move one aside.
        swap.replaceChildren(
          h("p", {}, "You already have ", String(cfg.maxActiveProjects), " active. Move one to Soon to make room:"),
          ...store.activeProjects(project.id).map((a) => h("button", {
            type: "button", class: "quiet wide",
            onclick: () => { store.setProjectStatus(a.id, "soon"); store.saveProject(project); dialog.close(); draw(); }
          }, a.name)));
        swap.scrollIntoView({ block: "nearest" });
      }
    },
      h("h2", {}, p ? "Edit project" : "Add a project"),
      h("label", { class: "field" }, "What needs doing?",
        h("input", { name: "name", id: "project-name", type: "text", maxlength: 80, autocomplete: "off", enterkeyhint: "done", value: p ? p.name : "", required: true })),
      h("fieldset", { onchange: () => swap.replaceChildren() }, h("legend", {}, "When"), choice("status", store.STATUSES, p ? p.status : "soon")),
      h("fieldset", {}, h("legend", {}, "Priority"), choice("priority", store.PRIORITIES, p ? p.priority : "medium")),
      swap,
      h("div", { class: "actions" },
        p && h("button", { type: "button", class: "quiet", id: "delete-project", onclick: () => { dialog.close(); remove(p.id); } }, "Remove"),
        h("span", { class: "gap" }),
        h("button", { type: "button", class: "quiet", onclick: () => dialog.close() }, "Cancel"),
        h("button", { class: "primary", id: "save-project" }, p ? "Save" : "Add")));
    dialog.replaceChildren(form);
    dialog.showModal();
    if (!p) form.elements.name.focus();
    else dialog.focus();
  }
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

  /* ---------- Progress ---------- */
  function viewProgress(now) {
    const all = store.state.history.slice().sort((a, b) => (a.at < b.at ? 1 : -1));
    const chores = all.filter((x) => x.type === "chore");
    const projects = all.filter((x) => x.type === "project");
    const dayLabel = (key) => {
      if (key === dates.dateKey(now)) return "Today";
      if (key === dates.dateKey(dates.addDays(now, -1))) return "Yesterday";
      const [y, m, d] = key.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("en-US",
        { weekday: "long", month: "long", day: "numeric", year: y === now.getFullYear() ? undefined : "numeric" });
    };
    const groups = new Map();
    for (const x of chores.slice(0, historyShown)) {
      const k = dates.dateKey(new Date(x.at));
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(x);
    }
    const line = (x, when) => h("li", {}, h("span", {}, x.title), h("time", { datetime: x.at }, when));
    return [
      header("Progress", h("p", { class: "note" }, "What you’ve taken care of.")),
      h("div", { class: "page" },
        h("section", { class: "card" }, h("div", { class: "head" }, h("h2", {}, "Recent chores")),
          groups.size ? [...groups].map(([k, items]) => [h("h3", {}, dayLabel(k)), h("ul", { class: "log" }, items.map((x) => line(x, clock(new Date(x.at)))))])
            : h("p", { class: "rest" }, "Chores you check off will show up here."),
          chores.length > historyShown && h("button", { class: "quiet wide", id: "more", onclick: () => { historyShown += 60; draw(); } }, "Show more")),
        h("section", { class: "card" }, h("div", { class: "head" }, h("h2", {}, "Finished projects")),
          projects.length ? h("ul", { class: "log" }, projects.map((x) => { const d = new Date(x.at); return line(x, `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" })}, ${clock(d)}`); }))
            : h("p", { class: "rest" }, "Finished Honey-Do projects will show up here.")))
    ];
  }

  /* ---------- Drawing ---------- */
  const views = { today: viewToday, week: viewWeek, projects: viewProjects, progress: viewProgress };
  function draw() {
    const focused = document.activeElement && document.activeElement.id;
    const y = window.scrollY;
    main.replaceChildren(...views[tab](new Date()));
    if (!store.saveOk) {
      main.querySelector(".page").prepend(h("p", { class: "card rest" }, "This browser isn’t letting the app save. Check that you’re not in a private tab."));
    }
    justChecked = null;
    const again = focused && main.querySelector("#" + CSS.escape(focused));
    if (again) again.focus({ preventScroll: true });
    window.scrollTo(0, y);
    for (const b of document.querySelectorAll("nav button")) {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    }
  }
  document.querySelector("nav").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    tab = b.dataset.tab;
    store.rollover();
    draw();
    window.scrollTo(0, 0);
  });

  /* ---------- Toast ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer;
  function toast(text, undo) {
    clearTimeout(toastTimer);
    const hide = () => toastEl.replaceChildren();
    toastEl.replaceChildren(h("div", {}, h("span", {}, text), undo && h("button", { onclick: () => { hide(); undo(); } }, "Undo")));
    toastTimer = setTimeout(hide, undo ? 7000 : 3000);
  }

  /* ---------- Keeping up with the clock ---------- */
  let currentDay;
  function refresh() {
    store.rollover();
    const day = dates.dateKey(new Date());
    if (day !== currentDay) { currentDay = day; openDays = null; }
    draw();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) refresh(); });
  window.addEventListener("storage", (e) => { if (e.key === store.KEY) { store.load(); draw(); } });
  // Once a minute: catches midnight and the evening messages while the app stays open.
  let lastStamp = "";
  setInterval(() => {
    const now = new Date();
    const o = overview(now);
    const stamp = dates.dateKey(now) + o.title + o.note;
    if (stamp !== lastStamp) { lastStamp = stamp; refresh(); }
  }, 60000);

  store.load();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  refresh();
})(window.HomeReset);
