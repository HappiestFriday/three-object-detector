"use strict";
(async function () {
  const $ = id => document.getElementById(id);
  const has = v => v !== null && v !== undefined;
  const pct = v => has(v) ? (v * 100).toFixed(1) + "%" : "Not added yet";
  const num = v => has(v) ? String(v) : "Not added yet";
  try {
    const [models, metrics] = await Promise.all([
      fetch("/api/models").then(r => r.json()),
      fetch("/metrics.json").then(r => r.ok ? r.json() : {}).catch(() => ({}))
    ]);
    $("msg").textContent = "";
    for (const m of models) {
      const x = metrics[m.id] || {};
      const f1 = has(x.precision) && has(x.recall) && x.precision + x.recall > 0 ? 2 * x.precision * x.recall / (x.precision + x.recall) : null;
      const card = document.createElement("div"); card.className = "card";
      const h = document.createElement("h2"); h.textContent = m.title; card.append(h);
      const t = document.createElement("table"); t.className = "kv";
      for (const [k, v] of [["Model file", m.file], ["Input size", m.size + " × " + m.size], ["Classes", m.labels.join(", ")],
        ["Training images", num(x.images)], ["Annotated objects", num(x.objects)], ["Precision", pct(x.precision)], ["Recall", pct(x.recall)],
        ["F1-score (from precision and recall)", pct(f1)], ["mAP@50", pct(x.map50)], ["mAP@50-95", pct(x.map5095)]]) {
        const tr = t.insertRow(); tr.insertCell().textContent = k; tr.insertCell().textContent = v;
      }
      card.append(t);
      if (x.confusionMatrix) {
        const img = document.createElement("img"); img.className = "cm"; img.src = x.confusionMatrix; img.alt = "Confusion matrix for " + m.title;
        img.onerror = () => img.remove(); card.append(img);
      }
      $("cards").append(card);
    }
  } catch (e) { $("msg").textContent = "Could not load the models: " + e.message; }
})();
