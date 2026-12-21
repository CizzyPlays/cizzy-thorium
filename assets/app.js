(() => {
  "use strict";

  const path = location.pathname.toLowerCase();
  const classId = path.includes("melee") ? "melee" : path.includes("ranger") ? "ranger" : "mage";
  const storageKey = `terraria-hub-v1-${classId}`;
  const $ = (selector, root = document) => root.querySelector(selector);

  let gearData;
  let checkedItems = loadProgress();

  function loadProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return new Set(Array.isArray(value) ? value : []);
    } catch {
      return new Set();
    }
  }

  function saveProgress() {
    localStorage.setItem(storageKey, JSON.stringify([...checkedItems]));
  }

  function wikiSearch(name, source) {
    const base = source === "Calamity"
      ? "https://calamitymod.wiki.gg/wiki/Special:Search?search="
      : source === "Thorium"
        ? "https://thoriummod.wiki.gg/wiki/Special:Search?search="
        : "https://terraria.wiki.gg/wiki/Special:Search?search=";
    return base + encodeURIComponent(name);
  }

  function wikiUrl(item) {
    // New data stores a direct, item-specific URL in item[4].
    // Old four-field data remains supported.
    return item[4] || wikiSearch(item[0], item[2]);
  }

  function itemKey(stageId, item) {
    return `${stageId}::${item[0]}`;
  }

  function isItemChecked(stageId, item) {
    // Accept the original site's name-only saved format as well as this version's unique stage key.
    return checkedItems.has(item[0]) || checkedItems.has(itemKey(stageId, item));
  }

  function ensureRoot() {
    const existing = $("#gear-list") || $("#gear") || $("#stages") ||
      $("#gear-container") || $("[data-gear-root]") || $(".gear-list") || $(".stages");
    if (existing) return existing;

    const root = document.createElement("div");
    root.id = "gear-list";
    root.className = "gear-list";
    const host = $("main") || $(".container") || document.body;
    host.appendChild(root);
    return root;
  }

  function ensureProgress() {
    let progress = $("#progress-text") || $(".progress-text") || $("[data-progress]");
    if (!progress) {
      progress = document.createElement("div");
      progress.id = "progress-summary";
      progress.className = "progress-summary";
      const root = ensureRoot();
      root.parentNode.insertBefore(progress, root);
    }
    return progress;
  }

  function addStyles() {
    if ($("#gear-data-patch-styles")) return;
    const style = document.createElement("style");
    style.id = "gear-data-patch-styles";
    style.textContent = `
      .gear-data-stage{margin:1.2rem 0;padding:1rem;border:1px solid rgba(160,160,190,.2);border-radius:14px;background:rgba(18,20,31,.72)}
      .gear-data-stage h2{margin:0 0 .35rem}
      .gear-data-gate,.gear-data-note{opacity:.78;font-size:.92rem}
      .gear-data-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:.55rem;margin-top:.8rem}
      .gear-data-item{display:flex;gap:.65rem;align-items:flex-start;padding:.7rem;border:1px solid rgba(160,160,190,.16);border-radius:10px;background:rgba(255,255,255,.025)}
      .gear-data-item input{margin-top:.25rem;accent-color:#a78bfa}
      .gear-data-item.is-done{opacity:.58}
      .gear-data-item.is-done .gear-data-name{text-decoration:line-through}
      .gear-data-name{font-weight:650}
      .gear-data-detail{display:block;font-size:.84rem;opacity:.75;margin-top:.2rem}
      .gear-data-meta{display:flex;gap:.35rem;align-items:center;flex-wrap:wrap;margin-top:.3rem;font-size:.78rem}
      .gear-data-source{border-radius:999px;padding:.12rem .45rem;background:rgba(150,150,170,.16)}
      .gear-data-source.vanilla{color:#cbd5e1}.gear-data-source.calamity{color:#fca5a5}.gear-data-source.thorium{color:#93c5fd}
      .gear-data-link{font-size:.8rem}
      .progress-summary{margin:.75rem 0 1rem;font-size:.9rem;opacity:.85}
      .gear-data-reset{margin-left:.7rem;cursor:pointer}
    `;
    document.head.appendChild(style);
  }

  function createItem(stage, item) {
    const [name, type = "Item", source = "Vanilla", detail = ""] = item;
    const key = itemKey(stage.id, item);
    const label = document.createElement("label");
    label.className = "gear-data-item";
    if (isItemChecked(stage.id, item)) label.classList.add("is-done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isItemChecked(stage.id, item);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        checkedItems.add(key);
        checkedItems.add(name);
      } else {
        checkedItems.delete(key);
        checkedItems.delete(name);
      }
      saveProgress();
      label.classList.toggle("is-done", checkbox.checked);
      updateProgress();
    });

    const content = document.createElement("span");
    content.className = "gear-data-content";

    const title = document.createElement("span");
    title.className = "gear-data-name";
    title.textContent = name;

    const meta = document.createElement("span");
    meta.className = "gear-data-meta";

    const typeTag = document.createElement("span");
    typeTag.className = "gear-data-source";
    typeTag.textContent = type;

    const sourceTag = document.createElement("span");
    sourceTag.className = `gear-data-source ${String(source).toLowerCase()}`;
    sourceTag.textContent = source;

    const link = document.createElement("a");
    link.className = "gear-data-link";
    link.href = wikiUrl(item);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Item info ↗";

    meta.append(typeTag, sourceTag, link);
    content.append(title, meta);

    if (detail) {
      const description = document.createElement("span");
      description.className = "gear-data-detail";
      description.textContent = detail;
      content.appendChild(description);
    }

    label.append(checkbox, content);
    return label;
  }

  function updateProgress() {
    if (!gearData) return;
    let total = 0;
    let done = 0;
    for (const stage of gearData.stages) {
      for (const items of Object.values(stage.gear || {})) {
        total += items.length;
        for (const item of items) {
          if (isItemChecked(stage.id, item)) done++;
        }
      }
    }
    const progress = ensureProgress();
    progress.textContent = `${done} / ${total} items checked (${total ? Math.round(done / total * 100) : 0}%)`;

    let reset = $(".gear-data-reset", progress);
    if (!reset) {
      reset = document.createElement("button");
      reset.type = "button";
      reset.className = "gear-data-reset";
      reset.textContent = "Reset this class";
      reset.addEventListener("click", () => {
        if (!confirm(`Reset all ${classId} progress on this browser?`)) return;
        checkedItems.clear();
        saveProgress();
        render();
      });
      progress.appendChild(reset);
    }
  }

  function render() {
    addStyles();
    const root = ensureRoot();
    root.replaceChildren();

    const classInfo = gearData.classes?.[classId] || { name: classId };
    const heading = document.createElement("div");
    heading.className = "gear-data-heading";
    const h1 = document.createElement("h1");
    h1.textContent = `${classInfo.name || classId} Progression`;
    heading.appendChild(h1);
    if (classInfo.subtitle) {
      const subtitle = document.createElement("p");
      subtitle.textContent = classInfo.subtitle;
      heading.appendChild(subtitle);
    }
    root.appendChild(heading);

    for (const stage of gearData.stages || []) {
      const items = stage.gear?.[classId] || [];
      if (!items.length) continue;

      const section = document.createElement("section");
      section.className = "gear-data-stage";

      const title = document.createElement("h2");
      title.textContent = stage.name;
      section.appendChild(title);

      if (stage.gate) {
        const gate = document.createElement("div");
        gate.className = "gear-data-gate";
        gate.textContent = stage.gate;
        section.appendChild(gate);
      }
      if (stage.note) {
        const note = document.createElement("p");
        note.className = "gear-data-note";
        note.textContent = stage.note;
        section.appendChild(note);
      }

      const list = document.createElement("div");
      list.className = "gear-data-items";
      for (const item of items) list.appendChild(createItem(stage, item));
      section.appendChild(list);
      root.appendChild(section);
    }
    updateProgress();
  }

  fetch("assets/gear.json", { cache: "no-cache" })
    .then(response => {
      if (!response.ok) throw new Error(`Could not load gear.json (${response.status})`);
      return response.json();
    })
    .then(data => {
      gearData = data;
      render();
    })
    .catch(error => {
      console.error(error);
      const root = ensureRoot();
      root.textContent = "Could not load the progression data. Check that assets/gear.json exists and is valid JSON.";
    });
})();
