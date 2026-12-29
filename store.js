/* Data layer: dates, saving, resets and every change to saved data.
   Nothing in here touches the page. */
(function (HR) {
  "use strict";
  const KEY = "home-reset"; // never rename: this is where saved data lives
  const VERSION = 1;
  const MAX_HISTORY = 3000;
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const cfg = HR.config;

  /* ---------- Local dates (never UTC) ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const dayName = (d) => DAYS[d.getDay()];
  function weekStart(d) {
    const first = Math.max(0, DAYS.indexOf(cfg.weekStartsOn));
    return addDays(d, -((d.getDay() - first + 7) % 7));
  }

  /* ---------- Loading and saving ---------- */
  const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const PRIORITIES = ["high", "medium", "low"];
  const STATUSES = ["active", "soon", "whenever"];

  function fresh(now) {
    return {
      version: VERSION,
      daily: { date: dateKey(now), done: {} },
      weekly: { start: dateKey(weekStart(now)), done: {} },
      lowEnergy: false,
      projects: cfg.starterProjects.map((p) => ({ ...p, completedAt: null })),
      history: []
    };
  }

  /* Fills gaps and keeps anything it doesn't recognise, so data saved by an
     older or newer version is carried along. If the saved format ever has to
     change, raise VERSION and convert the old shape here. */
  function normalize(raw, now) {
    const base = fresh(now);
    const s = { ...base, ...raw };
    s.version = Math.max(VERSION, Number(raw.version) || 0);
    for (const k of ["daily", "weekly"]) {
      if (!isObj(s[k])) s[k] = base[k];
      if (!isObj(s[k].done)) s[k].done = {};
    }
    s.lowEnergy = s.lowEnergy === true;
    s.projects = (Array.isArray(s.projects) ? s.projects : base.projects)
      .filter((p) => isObj(p) && p.id && p.name)
      .map((p) => ({
        ...p,
        priority: PRIORITIES.includes(p.priority) ? p.priority : "medium",
        status: STATUSES.includes(p.status) ? p.status : "whenever",
        completedAt: p.completedAt || null
      }));
    s.history = (Array.isArray(s.history) ? s.history : []).filter((h) => isObj(h) && h.id && h.at);
    return s;
  }

  let state;
  let saveOk = true;

  function load(now = new Date()) {
    let text = null;
    try { text = localStorage.getItem(KEY); } catch (e) { saveOk = false; }
    if (text === null) {
      state = state || fresh(now);
    } else {
      try {
        const raw = JSON.parse(text);
        if (!isObj(raw)) throw new Error("unexpected data");
        state = normalize(raw, now);
      } catch (e) {
        // Unreadable: set a copy aside rather than overwrite it.
        try { localStorage.setItem(KEY + "-unreadable", text); } catch (e2) { /* storage full */ }
        state = fresh(now);
      }
    }
    rollover(now);
    save();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); saveOk = true; }
    catch (e) { saveOk = false; }
  }

  /* Clears the daily and weekly checklists when their day or week has passed.
     History and projects are never touched. Returns true if anything reset. */
  function rollover(now = new Date()) {
    const today = dateKey(now);
    const week = dateKey(weekStart(now));
    let changed = false;
    if (state.daily.date !== today) {
      state.daily = { date: today, done: {} };
      if (cfg.lowEnergy.turnOffOvernight) state.lowEnergy = false;
      changed = true;
    }
    if (state.weekly.start !== week) {
      state.weekly = { start: week, done: {} };
      changed = true;
    }
    if (changed) save();
    return changed;
  }

  /* ---------- History ---------- */
  function record(id, type, title, at) {
    forget(id);
    state.history.push({ id, type, title, at });
    if (state.history.length > MAX_HISTORY) state.history = state.history.slice(-MAX_HISTORY);
  }
  function forget(id) { state.history = state.history.filter((h) => h.id !== id); }

  /* ---------- Chores ---------- */
  function toggleDaily(id, on, now = new Date()) {
    const task = cfg.daily.find((t) => t.id === id);
    const hid = `daily:${id}:${state.daily.date}`;
    if (on) { state.daily.done[id] = now.toISOString(); record(hid, "chore", task.name, now.toISOString()); }
    else { delete state.daily.done[id]; forget(hid); }
    save();
  }

  const stepKey = (chore, step) => (step ? `${chore.id}.${step.id}` : chore.id);
  const isStepDone = (chore, step) => !!state.weekly.done[stepKey(chore, step)];
  const isChoreDone = (chore) =>
    chore.steps ? chore.steps.every((s) => isStepDone(chore, s)) : isStepDone(chore);

  function toggleWeekly(choreId, stepId, on, now = new Date()) {
    const chore = Object.values(cfg.week).find((c) => c.id === choreId);
    const step = stepId ? chore.steps.find((s) => s.id === stepId) : null;
    const key = stepKey(chore, step);
    if (on) state.weekly.done[key] = now.toISOString(); else delete state.weekly.done[key];
    // A chore with steps reaches the history only once every step is done.
    const hid = `weekly:${chore.id}:${state.weekly.start}`;
    if (isChoreDone(chore)) record(hid, "chore", chore.title, now.toISOString()); else forget(hid);
    save();
  }

  function setLowEnergy(on) { state.lowEnergy = on; save(); }

  /* ---------- Projects ---------- */
  const findProject = (id) => state.projects.find((p) => p.id === id);
  const activeProjects = (exceptId) =>
    state.projects.filter((p) => p.status === "active" && !p.completedAt && p.id !== exceptId);
  const canActivate = (id) => activeProjects(id).length < cfg.maxActiveProjects;

  function saveProject({ id, name, priority, status }) {
    if (status === "active" && !canActivate(id)) return false;
    const existing = id && findProject(id);
    if (existing) Object.assign(existing, { name, priority, status });
    else state.projects.push({
      id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name, priority, status, completedAt: null
    });
    save();
    return true;
  }

  function completeProject(id, on, now = new Date()) {
    const p = findProject(id);
    if (on) {
      p.completedAt = now.toISOString();
      record(`project:${id}`, "project", p.name, p.completedAt);
    } else {
      p.completedAt = null;
      if (p.status === "active" && !canActivate(id)) p.status = "soon";
      forget(`project:${id}`);
    }
    save();
  }

  function setProjectStatus(id, status) { findProject(id).status = status; save(); }

  /* Removes a project and returns a function that puts it back.
     A finished project's line in the history stays either way. */
  function removeProject(id) {
    const i = state.projects.findIndex((p) => p.id === id);
    const [gone] = state.projects.splice(i, 1);
    save();
    return () => {
      if (gone.status === "active" && !gone.completedAt && !canActivate(gone.id)) gone.status = "soon";
      state.projects.splice(Math.min(i, state.projects.length), 0, gone);
      save();
    };
  }

  HR.dates = { dateKey, addDays, dayName, weekStart };
  HR.store = {
    KEY, PRIORITIES, STATUSES, load, rollover, toggleDaily, toggleWeekly, isStepDone, isChoreDone,
    setLowEnergy, findProject, activeProjects, canActivate, saveProject, completeProject,
    setProjectStatus, removeProject,
    get state() { return state; },
    get saveOk() { return saveOk; }
  };
})(window.HomeReset);
