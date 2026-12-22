"use strict";
(function () {
  const $ = id => document.getElementById(id);
  let rows = [], shown = [];

  async function load() {
    if (!window.DB) { $("hist-msg").textContent = "Database not set up yet. Fill in public/config.js (see README)."; return; }
    $("hist-msg").textContent = "Loading…";
    $("mod").length = 1;
    const { data, error } = await DB.from("detections").select("*").order("created_at", { ascending: false }).limit(500);
    if (error) { $("hist-msg").textContent = "Could not load history: " + error.message; return; }
    rows = data;
    for (const name of [...new Set(rows.map(r => r.model))].sort()) $("mod").add(new Option(name, name));
    $("hist-msg").textContent = rows.length ? "" : "No saved detections yet. Run a detection and it will appear here.";
    render();
  }

  function render() {
    const q = $("q").value.trim().toLowerCase(), src = $("src").value, mod = $("mod").value;
    const list = rows.filter(r => (!src || r.source === src) && (!mod || r.model === mod) &&
      (!q || (r.model + " " + Object.keys(r.counts || {}).join(" ")).toLowerCase().includes(q)));
    shown = list;
    const avg = list.length ? Math.round(list.reduce((s, r) => s + Number(r.inference_ms), 0) / list.length) : 0;
    $("sum").textContent = list.length + " records · average inference " + avg + " ms";
    const body = document.querySelector("#hist tbody");
    body.replaceChildren();
    for (const r of list) {
      const tr = body.insertRow();
      const found = Object.entries(r.counts || {}).map(([k, v]) => k + " ×" + v).join(", ") || "none";
      [new Date(r.created_at).toLocaleString(), r.username || "-", r.source, r.model, r.object_count, found,
        Math.round(r.confidence * 100) + "%", Math.round(r.inference_ms) + " ms"].forEach(v => { tr.insertCell().textContent = v; });
      const del = document.createElement("button");
      del.type = "button"; del.textContent = "Delete"; del.className = "danger";
      del.addEventListener("click", async () => {
        if (!confirm("Delete this record?")) return;
        const { error, count } = await DB.from("detections").delete({ count: "exact" }).eq("id", r.id);
        if (error) { $("hist-msg").textContent = "Could not delete: " + error.message; return; }
        if (!count) { $("hist-msg").textContent = "The database refused to delete this record. Run supabase/fix-delete.sql in Supabase, then press Refresh."; return; }
        rows = rows.filter(x => x.id !== r.id); render();
      });
      tr.insertCell().append(del);
    }
  }

  $("refresh").addEventListener("click", load);
  $("del-all").addEventListener("click", async () => {
    if (!window.DB || !rows.length) { $("hist-msg").textContent = "There is nothing to delete."; return; }
    if (!confirm("Delete ALL saved detections (" + rows.length + " shown)? This cannot be undone.")) return;
    const { error, count } = await DB.from("detections").delete({ count: "exact" }).not("id", "is", null);
    if (error) { $("hist-msg").textContent = "Could not delete: " + error.message; return; }
    if (!count) { $("hist-msg").textContent = "The database refused to delete. Run supabase/fix-delete.sql in Supabase, then press Refresh."; return; }
    rows = []; render(); $("hist-msg").textContent = "Deleted " + count + " records.";
  });
  $("csv").addEventListener("click", () => {
    const esc = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const head = ["date", "user", "source", "detector", "objects", "found", "threshold", "inference_ms"];
    const lines = shown.map(r => [r.created_at, r.username, r.source, r.model, r.object_count, JSON.stringify(r.counts), r.confidence, r.inference_ms].map(esc).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.join(","), ...lines].join("\n")], {type: "text/csv"}));
    a.download = "detection-history.csv"; a.click();
  });
  ["q", "src", "mod"].forEach(id => $(id).addEventListener("input", render));
  load();
})();
