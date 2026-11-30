"use strict";

const historyStorageKey = "hadas-historial-proveedores-v1";
const catalogYear = 2026;
const historicProducts = {
  grana: {
    name: "Gargantilla Grana Corazón",
    url: "https://gabrielasanchez.com/collections/querido-mexico/products/gargantilla-grana-corazon",
    photo: "gs-grana.jpg",
  },
  calacas: {
    name: "Aretes Calacas Pareja",
    url: "https://gabrielasanchez.com/collections/calacas/products/aretes-pareja-de-calacas",
    photo: "gs-calacas.jpg",
  },
};
const annualRankings = [
  {year: 2024, source: "https://gabrielasanchez.com/inicio-navidad-2024/", positions: [["grana", 1], ["calacas", 2]]},
  {year: 2025, source: "https://gabrielasanchez.com/guia-de-regalos/", positions: [["calacas", 1], ["grana", 8]]},
];
const historyExamples = [
  ...annualRankings.flatMap(ranking => ranking.positions.map(([product, position]) => ({
    ...historicProducts[product], year: ranking.year, season: "navidad", signal: "best",
    supplier: "Gabriela Sánchez", proofUrl: ranking.source, proofLabel: "Publicación de fin de año",
    evidence: `Puesto ${position} en el ranking anual de la marca para ${ranking.year}.`,
  }))),
  {
    year: 2025, season: "navidad", signal: "season", supplier: "Kuin’s Jewelry",
    name: "Dije muñeco de nieve E", photo: "kuin-nieve.jpg",
    url: "https://www.kplata.com/product-page/dije-mu%C3%B1eco-de-nieve-e",
    proofUrl: "https://www.kplata.com/", proofLabel: "Catálogo navideño 2025",
    evidence: "Aparece en el catálogo navideño 2025.",
  },
  {
    year: 2025, season: "navidad", signal: "season", supplier: "Kuin’s Jewelry",
    name: "Osito Navidad I", photo: "kuin-osito.jpg",
    url: "https://www.kplata.com/product-page/osito-navidad-i",
    proofUrl: "https://www.kplata.com/", proofLabel: "Catálogo navideño 2025",
    evidence: "Aparece en el catálogo navideño 2025.",
  },
  ...products.filter(product => product.id !== "gs-grana").flatMap(product => product.seasons.map(season => ({
    year: catalogYear, observedOn: "2026-11-28", season,
    name: product.name, supplier: suppliers[product.supplier].name, signal: product.signal,
    url: product.url, proofUrl: product.evidenceUrl, photo: product.photo, evidence: product.evidence,
    price: product.price, location: suppliers[product.supplier].location,
  }))),
];

const histSeason = byId("hist-temporada");
const yearA = byId("hist-anio-a");
const yearB = byId("hist-anio-b");
const historyForm = byId("hist-form");
const backupFileInput = byId("hist-archivo");
const status = byId("hist-estado");
const catalogYears = [...new Set(historyExamples.map(row => row.year))];
let savedHistory = [];

function publicUrl(value) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error("Escribe un enlace completo a la fuente o a la foto."); }
  if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Usa enlaces HTTP o HTTPS.");
  return parsed.href;
}

function validateHistoryRow(row) {
  const year = Number(row?.year);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) throw new Error("El año debe estar entre 1900 y 2100.");
  if (!["navidad", "febrero", "mayo"].includes(row.season) || !Object.hasOwn(labels, row.signal)) {
    throw new Error("Revisa la temporada y el tipo de evidencia.");
  }
  const observedOn = String(row.observedOn ?? "");
  const date = new Date(observedOn + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(observedOn) || isNaN(date) || date.toISOString().slice(0, 10) !== observedOn) {
    throw new Error("Indica una fecha de consulta válida.");
  }

  const supplier = String(row.supplier ?? "").trim();
  const name = String(row.name ?? "").trim();
  const evidence = String(row.evidence ?? "").trim();
  if (!supplier || !name || !evidence) throw new Error("Completa el proveedor, el producto y la evidencia.");
  const url = publicUrl(row.url);
  const photo = row.photo ? publicUrl(row.photo) : "";
  return {year, season: row.season, signal: row.signal, observedOn, supplier, name, evidence, url, photo};
}

function historyKey(row) {
  return JSON.stringify([row.year, row.season, row.observedOn, row.supplier.toLowerCase(), row.name.toLowerCase(), row.signal, row.url]);
}

function readSavedHistory() {
  return JSON.parse(localStorage.getItem(historyStorageKey) || "[]").map(validateHistoryRow);
}

function saveNewHistory(rows) {
  try {
    // Otra pestaña del tablero puede haber agregado fichas desde la última lectura.
    const merged = new Map([...readSavedHistory(), ...savedHistory].map(row => [historyKey(row), row]));
    savedHistory = [...merged.values()];
  } catch { /* Conserva la copia en memoria si el almacenamiento está desactivado. */ }
  const known = new Set(savedHistory.map(historyKey));
  const unique = rows.filter(row => {
    const key = historyKey(row);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
  if (!unique.length) {
    status.textContent = "Esas fichas ya están en el historial.";
    return;
  }

  savedHistory = [...savedHistory, ...unique];
  const message = unique.length === 1 ? "Guardaste 1 ficha." : `Guardaste ${unique.length} fichas.`;
  try {
    localStorage.setItem(historyStorageKey, JSON.stringify(savedHistory));
    status.textContent = message;
  } catch {
    status.textContent = message + " Exporta un respaldo antes de cerrar. El navegador no pudo guardar los cambios.";
  }

  const last = unique.at(-1);
  histSeason.value = last.season;
  const earlier = [...historyExamples, ...savedHistory]
    .filter(row => row.season === last.season && row.year < last.year)
    .map(row => row.year).sort((a, b) => b - a)[0];
  renderHistoryYears(earlier ?? Number(yearA.value), last.year);
  renderHistory();
}

function addElement(parent, tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function appendHistoryCard(parent, row) {
  const card = addElement(parent, "article", "", "historical-product");
  if (row.photo) {
    const photo = addElement(card, "img");
    photo.src = row.photo.startsWith("http") ? row.photo : "fotos-proveedores/" + row.photo;
    photo.alt = "Foto de " + row.name;
    photo.loading = "lazy";
    photo.addEventListener("error", () => photo.remove(), {once: true});
  }
  const details = addElement(card, "div");
  addElement(details, "p", row.supplier + " · " + labels[row.signal], "product-source");
  addElement(details, "h4", row.name);
  if (row.location) addElement(details, "p", row.location, "history-date");
  addElement(details, "p", row.evidence);
  if (row.price) addElement(details, "p", row.price);
  if (row.observedOn) {
    const [year, month, day] = row.observedOn.split("-");
    addElement(details, "p", `Consulta ${day}/${month}/${year}`, "history-date");
  }
  const links = addElement(details, "div", "", "product-links");
  addElement(links, "a", "Ver ficha").href = row.url;
  if (row.proofUrl && row.proofUrl !== row.url) {
    addElement(links, "a", row.proofLabel ?? "Ver evidencia").href = row.proofUrl;
  }
}

function renderHistoryYears(left = 2025, right = catalogYear) {
  const years = [...new Set([...catalogYears, ...savedHistory.map(row => row.year)])].sort((a, b) => b - a);
  for (const [select, selected] of [[yearA, left], [yearB, right]]) {
    select.replaceChildren(...years.map(year => new Option(year, year, false, year === selected)));
  }
}

function renderHistory() {
  const comparison = byId("hist-comparacion");
  comparison.replaceChildren();
  const summaries = [];
  for (const year of [Number(yearA.value), Number(yearB.value)]) {
    const rows = [...historyExamples, ...savedHistory].filter(row => row.year === year && row.season === histSeason.value);
    const panel = addElement(comparison, "div", "", "history-year");
    const header = addElement(panel, "div", "", "history-year-heading");
    addElement(header, "h3", String(year));
    addElement(header, "p", rows.length === 1 ? "1 ficha registrada" : `${rows.length} fichas registradas`);
    if (!rows.length) addElement(panel, "p", "Aún no hay fichas guardadas para esta temporada.", "history-empty");
    rows.forEach(row => appendHistoryCard(panel, row));
    summaries.push(`${year}, ${rows.length} fichas`);
  }
  byId("hist-resultados").textContent = summaries.join(". ");
  byId("hist-exportar").disabled = savedHistory.length === 0;
}

try {
  savedHistory = readSavedHistory();
} catch {
  status.textContent = "No se pudo cargar el historial de este navegador. Puedes importar un respaldo.";
}

renderHistoryYears();
renderHistory();
for (const filter of [histSeason, yearA, yearB]) filter.addEventListener("change", renderHistory);
historyForm.elements.year.value = String(Math.max(...catalogYears, ...savedHistory.map(row => row.year)) + 1);
historyForm.elements.observedOn.valueAsDate = new Date();

historyForm.addEventListener("submit", event => {
  event.preventDefault();
  try {
    saveNewHistory([validateHistoryRow(Object.fromEntries(new FormData(historyForm)))]);
  } catch (error) {
    status.textContent = error.message;
  }
});

byId("hist-exportar").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({version: 1, entries: savedHistory}, null, 2)], {type: "application/json"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hadas-historial-proveedores.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

byId("hist-importar").addEventListener("click", () => backupFileInput.click());
backupFileInput.addEventListener("change", async () => {
  const file = backupFileInput.files[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (backup?.version !== 1 || !Array.isArray(backup.entries)) throw new Error("Selecciona un respaldo de historial de Hadas.");
    saveNewHistory(backup.entries.map(validateHistoryRow));
  } catch (error) {
    status.textContent = error instanceof SyntaxError ? "No se pudo leer el respaldo JSON." : error.message;
  } finally {
    backupFileInput.value = "";
  }
});
