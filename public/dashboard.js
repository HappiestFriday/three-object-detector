"use strict";
(function () {
  const $ = id => document.getElementById(id);
  function bars(el, entries, empty) {
    el.replaceChildren();
    if (!entries.length) { el.textContent = empty; el.className = "muted"; return; }
    const max = Math.max(...entries.map(e => e[1]));
    for (const [label, value] of entries) {
      const row = document.createElement("div"); row.className = "barrow";
      const name = document.createElement("span"); name.textContent = label;
      const track = document.createElement("div"); track.className = "bartrack";
      const fill = document.createElement("div"); fill.className = "barfill"; fill.style.width = (value / max * 100) + "%";
      track.append(fill);
      const num = document.createElement("strong"); num.textContent = value;
      row.append(name, track, num); el.append(row);
    }
  }
  async function load() {
    let user = "-"; try { user = localStorage.getItem("odl-user") || "-"; } catch (e) {}
    $("rep-meta").textContent = "Generated " + new Date().toLocaleString() + " by " + user;
    if (!window.DB) { $("dash-msg").textContent = "Database not set up yet. Fill in public/config.js."; return; }
    const [d, f] = await Promise.all([
      DB.from("detections").select("*").order("created_at", { ascending: false }).limit(1000),
      DB.from("feedback").select("*").order("created_at", { ascending: false }).limit(200)
    ]);
    if (d.error || f.error) { $("dash-msg").textContent = "Could not load data: " + (d.error || f.error).message; return; }
    const runs = d.data, fb = f.data;
    $("dash-msg").textContent = runs.length ? "" : "No detections saved yet. Run a detection first.";

    const objects = runs.reduce((s, r) => s + r.object_count, 0);
    const avg = runs.length ? Math.round(runs.reduce((s, r) => s + Number(r.inference_ms), 0) / runs.length) : 0;
    const stats = [["Detection runs", runs.length], ["Objects found", objects], ["Avg inference", avg + " ms"],
      ["Runs with no object", runs.filter(r => r.object_count === 0).length], ["Feedback reports", fb.length]];
    $("stats").replaceChildren(...stats.map(([label, value]) => {
      const box = document.createElement("div"); box.className = "stat";
      const n = document.createElement("strong"); n.textContent = value;
      const l = document.createElement("span"); l.textContent = label;
      box.append(n, l); return box;
    }));

    const classes = {}, days = {}, models = {};
    for (const r of runs) {
      for (const [k, v] of Object.entries(r.counts || {})) classes[k] = (classes[k] || 0) + v;
      const day = r.created_at.slice(0, 10); days[day] = (days[day] || 0) + 1;
      const m = models[r.model] || (models[r.model] = { n: 0, ms: 0 }); m.n++; m.ms += Number(r.inference_ms);
    }
    bars($("by-class"), Object.entries(classes).sort((a, b) => b[1] - a[1]), "No objects found yet.");
    bars($("by-day"), Object.entries(days).sort().slice(-14), "No data yet.");
    bars($("by-model"), Object.entries(models).map(([k, m]) => [k + " (" + Math.round(m.ms / m.n) + " ms)", m.n]), "No data yet.");
    const list = $("fb"); list.replaceChildren();
    if (!fb.length) list.textContent = "No feedback yet.";
    for (const x of fb.slice(0, 8)) {
      const li = document.createElement("li"), when = document.createElement("small");
      li.textContent = x.note; when.textContent = new Date(x.created_at).toLocaleString(); li.append(when); list.append(li);
    }
  }
  $("print").addEventListener("click", () => window.print());
  load();
})();
