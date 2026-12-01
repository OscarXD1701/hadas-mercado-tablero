"use strict";

const byId = id => document.getElementById(id);
const report = window.analisisProveedores;
const states = { Colima: "colima", Jalisco: "jalisco", "Michoacán": "michoacan" };
const priceFormat = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const captureDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" });
const captured = (report?.publicaciones ?? []).filter(item => item.tipo === "precio_catalogo");
const observed = new Map(captured.map(item => [item.id, item]));
const discoveredSuppliers = Object.fromEntries(Object.entries(report?.proveedores ?? {})
  .filter(([, source]) => source.descripcion)
  .map(([key, source]) => [key, {
    name: source.nombre, region: states[source.estado], location: source.ubicacion,
    url: source.condiciones, description: source.descripcion, terms: source.compra,
  }]));

const suppliers = {
  ...nearbySuppliers,
  ...discoveredSuppliers,
  aloha: {
    name: "Aloha Joyería", url: "https://aloha.com.mx/",
    description: "Joyería artesanal e insumos. Piedras naturales, perlas y chapa de oro.",
    terms: "La portada anuncia precio de mayoreo desde 12 piezas combinables. Confirma el mínimo vigente.",
  },
  once: {
    name: "Oncelunas", url: "https://oncelunas.mx/",
    description: "Collares, dijes y pulseras. Catálogo con colecciones por ocasión.",
    terms: "Anuncia mayoreo desde una pieza y envíos a todo México.",
  },
  nihao: {
    name: "NihaoJewelry", url: "https://mx.nihaojewelry.com/wholesale/stone-necklace",
    description: "Plataforma de mayoreo con collares de cuentas y piedras. Algunos modelos muestran conteos.",
    terms: "Los mínimos dependen del modelo. Revisa origen, flete y entrega en la ficha.",
  },
  monk: {
    name: "Monk Jewelry", url: "https://www.monkjewerly.mx/",
    description: "Artesanal, con cuarzo, perlas y madreperla. Su portada identifica productos populares.",
    terms: "Anuncia envío nacional y mayoreo. Solicita el precio mayorista.",
  },
  gabriela: {
    name: "Gabriela Sánchez", url: "https://gabrielasanchez.com/pages/mayoreo",
    description: "Programa de distribución de joyería artesanal en plata, de segmento premium.",
    terms: "Solicita condiciones de mayoreo. Su lista de 2024 es una referencia anual de la marca.",
  },
};

const seasons = {
  todas: {
    label: "Todas las temporadas", date: "Vista general",
    pick: "Compara opciones de compra por temporada",
    reason: "Explora piezas para Navidad, San Valentín y Día de las Madres. En Movimiento puedes ver cifras publicadas por producto.",
    order: "Abre la ficha del proveedor para confirmar materiales, precio mayorista y entrega a Colima.",
  },
  navidad: {
    label: "Navidad y fin de año", date: "Noviembre–diciembre",
    pick: "Collares de cuentas y sets para regalo",
    reason: "Nihao incluye collares de piedra natural roja en su catálogo navideño y publica cifras para modelos de cuentas y perla. Aloha destaca un set de pulseras de piedra y cristal.",
    order: "Cotiza un collar de piedra y un set de pulseras como opciones de regalo. Confirma entrega en Colima antes de la fecha de venta.",
  },
  febrero: {
    label: "San Valentín", date: "14 de febrero",
    pick: "Collares y pulseras con corazón",
    reason: "Oncelunas y Nihao publican modelos de corazón para San Valentín. Aloha destaca un set de corazón entre sus más vendidos generales.",
    order: "Cotiza un collar con corazón y un set compatible con el estilo de Hadas. Pide al proveedor su top de las semanas previas al 14 de febrero.",
  },
  mayo: {
    label: "Día de las Madres", date: "10 de mayo",
    pick: "Collares con dedicatoria y pulseras con perla",
    reason: "Oncelunas ofrece un collar con la palabra «Mamá». Aloha tiene pulseras con perla o ágata en su selección para la fecha. La personalización también aparece entre sus más vendidos generales.",
    order: "Cotiza una pieza con dedicatoria y una pulsera. Verifica el material, el tiempo de armado y la fecha límite para pedidos personalizados.",
  },
};

const labels = { catalog: "Catálogo y precio", season: "Colección o etiqueta de temporada", best: "Lista de más vendidos", volume: "Unidades vendidas publicadas" };

const canonicalUrl = source => decodeURI(new URL(source).pathname);
const discovered = captured.filter(item => item.senales?.length && suppliers[item.proveedor_id]).map(item => {
  const listedSeasons = item.senales.map(signal => signal.temporada).filter(key => key);
  const signals = [...new Set([...item.senales.map(signal => signal.tipo), "catalog"])];
  const curated = nearbyProducts.find(product => product.supplier === item.proveedor_id
    && canonicalUrl(product.url) === canonicalUrl(item.url));
  return {
    id: item.id, supplier: item.proveedor_id, name: item.producto, type: item.categoria, signals,
    seasons: [...new Set([...listedSeasons, ...item.temporadas_sugeridas, ...(curated?.seasons ?? [])])], listedSeasons,
    evidence: signals.includes("best") ? "El proveedor incluye esta pieza en su lista general. La lista deja abiertos el periodo y las unidades vendidas." : curated?.evidence,
    sources: item.senales, photo: curated?.photo, remotePhoto: item.imagen, url: item.url, material: item.material ?? curated?.material,
    availability: item.disponibilidad,
  };
});
const discoveredPaths = new Set(discovered.map(item => item.supplier + canonicalUrl(item.url)));

const products = [
  ...nearbyProducts.filter(item => !discoveredPaths.has(item.supplier + canonicalUrl(item.url))),
  ...discovered,
  {
    id: "nh-bow", supplier: "nihao", type: "Collares", signal: "volume", seasons: ["navidad"],
    name: "Collar de cuentas con moño", material: "Cristal y acero titanio",
    evidence: "1,600+ vendidos según la ficha. Periodo y mercado sin especificar.",
    price: "MXN $46.56–48.08 publicados. Mínimo de 1 pieza.",
    photo: "nh-bow.webp", url: "https://mx.nihaojewelry.com/ig-style-sweet-shiny-bow-knot-crystal-titanium-steel-necklace-in-bulk-nh10737601.html",
  },
  {
    id: "nh-envelope", supplier: "nihao", type: "Collares", signal: "volume", seasons: ["febrero"],
    name: "Collar con dije de sobre", material: "Acero titanio galvanizado, según la ficha",
    evidence: "6,100+ vendidos según la ficha. Periodo y mercado sin especificar.",
    photo: "nh-envelope.webp", url: "https://mx.nihaojewelry.com/fashion-envelope-stainless-steel-titanium-steel-plating-pendant-necklace-1-piece-nh10097379.html?nh_source=productdetail",
  },
  {
    id: "nh-heart-pearl", supplier: "nihao", type: "Collares", signal: "volume", seasons: ["febrero", "mayo"],
    name: "Collar en capas con corazón y perla", material: "Acero inoxidable 304 con chapa de oro",
    evidence: "1,600+ vendidos según la ficha. Periodo y mercado sin especificar.",
    photo: "nh-heart-pearl.webp", url: "https://mx.nihaojewelry.com/simple-style-heart-shape-titanium-steel-plating-inlay-pearl-18k-gold-plated-layered-necklaces-nh10355223.html?nh_source=productdetail",
  },
  {
    id: "nh-pearl", supplier: "nihao", type: "Collares", signal: "volume", seasons: ["navidad", "mayo"],
    name: "Collar con colgante de perla", material: "Acero inoxidable 304 con chapa de oro",
    evidence: "897 vendidos según la ficha. Periodo y mercado sin especificar.",
    photo: "nh-pearl.webp", url: "https://mx.nihaojewelry.com/fashion-water-droplets-titanium-steel-pendant-necklace-tassel-plating-inlay-pearl-zircon-stainless-steel-necklaces-nh10034662.html?nh_source=productdetail",
  },
  {
    id: "nh-layered-heart", supplier: "nihao", type: "Collares", signal: "volume", seasons: ["febrero"],
    name: "Collar en capas con corazón", material: "Acero inoxidable 304 con chapa de oro",
    evidence: "799 vendidos según la ficha. Periodo y mercado sin especificar.",
    photo: "nh-layered-heart.webp", url: "https://mx.nihaojewelry.com/korean-style-heart-shape-titanium-steel-layered-plating-18k-gold-plated-layered-necklaces-nh10354789.html?nh_source=productdetail",
  },
  {
    id: "nh-red", supplier: "nihao", type: "Collares", signal: "season", seasons: ["navidad"],
    name: "Collar de cuentas de piedra roja", material: "Piedra natural declarada",
    evidence: "Figura en la categoría de joyería navideña al mayoreo.",
    photo: "nh-red.webp", url: "https://mx.nihaojewelry.com/vintage-style-festival-necklace-in-red-featuring-natural-stone-with-beaded-chain-nh13059514.html",
    evidenceUrl: "https://mx.nihaojewelry.com/wholesale/christmas-jewelry",
  },
  {
    id: "aloha-heart", supplier: "aloha", type: "Sets", signal: "best", seasons: ["navidad", "febrero"],
    name: "Set de pulseras Dulce corazón", material: "Acerina, cristal y chapa de oro",
    evidence: "Aloha lo destaca en «Lo más vendido». Lista general, sin unidades ni periodo.",
    price: "MXN $138 publicados al aplicar mayoreo desde 12 piezas combinables.",
    photo: "aloha-heart.jpg", url: "https://aloha.com.mx/products/set-dulce-corazon-piedra-natural-acerina-chapa-de-oro-y-cristal",
    evidenceUrl: "https://aloha.com.mx/",
  },
  {
    id: "gs-postales", supplier: "gabriela", type: "Collares", signal: "season", seasons: ["navidad"],
    name: "Gargantilla Posada con Piñata", material: "Referencia de segmento premium",
    evidence: "Forma parte de Postales de México, una colección navideña de la marca.",
    photo: "gs-postales.jpg", url: "https://gabrielasanchez.com/collections/postales-de-mexico/products/gargantilla-posada-con-pinata",
    evidenceUrl: "https://gabrielasanchez.com/collections/postales-de-mexico",
  },
  {
    id: "gs-grana", supplier: "gabriela", type: "Collares", signal: "best", seasons: ["navidad", "febrero"],
    name: "Gargantilla Grana Corazón", material: "Referencia de segmento premium",
    evidence: "Puesto 1 del listado de la marca para todo 2024. Sirve como referencia anual del motivo.",
    photo: "gs-grana.jpg", url: "https://gabrielasanchez.com/collections/querido-mexico/products/gargantilla-grana-corazon",
  },
  {
    id: "once-heart", supplier: "once", type: "Collares", signal: "season", seasons: ["febrero"],
    name: "Collar corazón con cadena de bolitas", material: "Acabado dorado",
    evidence: "Listado en la colección «San Valentín» de Oncelunas.",
    photo: "once-heart.jpg", url: "https://oncelunas.mx/products/collar-ol-96",
    evidenceUrl: "https://oncelunas.mx/collections/san-valentin",
  },
  {
    id: "nh-heart", supplier: "nihao", type: "Collares", signal: "season", seasons: ["febrero"],
    name: "Collar corazón con cuentas cuadradas", material: "Acero inoxidable 304 con chapa de oro",
    evidence: "La ficha identifica el Día de San Valentín como ocasión.",
    photo: "nh-heart.webp",
    url: "https://mx.nihaojewelry.com/18k-gold-plated-304-stainless-steel-vacuum-electroplating-in-furnace-heart-shaped-elegant-o-chain-box-chain-square-pearl-chain-necklace-suitable-for-women-to-wear-on-valentine-s-day-or-dates-nh11641141.html",
  },
  {
    id: "once-mama", supplier: "once", type: "Collares", signal: "season", seasons: ["mayo"],
    name: "Collar Mamá con circonia", material: "Diseño con dedicatoria",
    evidence: "Listado en la colección «Para Mamá» de Oncelunas.",
    photo: "once-mama.jpg", url: "https://oncelunas.mx/products/collar-mama-zirconia",
    evidenceUrl: "https://oncelunas.mx/collections/para-mama",
  },
  {
    id: "aloha-perla", supplier: "aloha", type: "Pulseras", signal: "season", seasons: ["mayo"],
    name: "Pulsera ajustable con perla Mallorca", material: "Modelo infantil",
    evidence: "Aloha la incluye en «Especiales para Mamá». Referencia para una propuesta familiar.",
    photo: "aloha-perla.jpg", url: "https://aloha.com.mx/collections/especiales-para-mama/products/pulsera-ajustable-pela-mallorca-ninos",
    evidenceUrl: "https://aloha.com.mx/collections/especiales-para-mama",
  },
  {
    id: "aloha-inicial", supplier: "aloha", type: "Pulseras", signal: "best", seasons: ["febrero", "mayo"],
    name: "Pulsera con inicial y piedra", material: "Cuarzo rosa o amatista con chapa de oro",
    evidence: "Aloha la destaca en «Lo más vendido». Lista general, sin unidades ni periodo.",
    price: "MXN $120 publicados al aplicar mayoreo desde 12 piezas combinables.",
    photo: "aloha-inicial.jpg", url: "https://aloha.com.mx/products/pulsera-amor-elige-tu-letra",
    evidenceUrl: "https://aloha.com.mx/",
  },
  {
    id: "once-inicial", supplier: "once", type: "Collares", signal: "best", seasons: ["febrero", "mayo"],
    name: "Collar con inicial y circonia", material: "Diseño con inicial",
    evidence: "Oncelunas lo marca como «Más vendido» en su lista general.",
    photo: "once-inicial.jpg", url: "https://oncelunas.mx/products/collar-inicial-roca-dorada-copia",
    evidenceUrl: "https://oncelunas.mx/collections/top-ventas",
  },
  {
    id: "monk-cuarzo", supplier: "monk", type: "Aretes", signal: "best", seasons: ["navidad", "mayo"],
    name: "Aretes de cuarzo rosa", material: "Piedra natural",
    evidence: "Aparecen bajo «Más vendidos» en la portada de Monk. Ayudan a comparar una alternativa artesanal.",
    photo: "monk-cuarzo.jpg", url: "https://www.monkjewerly.mx/product-page/aretes-de-cuarzo-rosa",
    evidenceUrl: "https://www.monkjewerly.mx/",
  },
];

let activeSeason = "todas";

const localPicks = {
  todas: "Compara precios y mínimos en Colima",
  navidad: "Collar de piedra y paquetes de pulseras",
  febrero: "Anillos de corazón y dijes con inicial",
  mayo: "Dijes con inicial y collares de piedra",
};
const localReasons = {
  todas: "Compara aretes, anillos, dijes, pulseras y collares de ambos mayoristas. En Análisis puedes ver los rangos por tipo de pieza.",
  navidad: "ALTOR publica un paquete de 12 pulseras por $348. MAALVA muestra un collar de piedra a $165.",
  febrero: "El motivo de corazón aparece en opciones de MAALVA como un choker de tela ($52) y un dije con inicial ($117). Son modelos para cotizar por su diseño.",
  mayo: "Compara el dije con inicial de MAALVA ($105), sus collares con perlas y las pulseras laminadas de ALTOR ($59).",
};
const regionalPicks = {
  todas: "Compara la oferta de Jalisco",
  navidad: "Semanarios y pulseras con perla",
  febrero: "Arracadas de corazón y collares para pareja",
  mayo: "Collares Madre e Hija y pulseras con madreperla",
};
const regionalReasons = {
  todas: "Taibell publica una lista de más vendidos. D’kei etiqueta piezas para San Valentín y Día de las Madres.",
  navidad: "D’kei publica un semanario de 7 pulseras por $399. Crisaluna muestra opciones con hematita y perlas.",
  febrero: "D’kei publica arracadas con perla a $200 y un collar separable de corazón a $238.",
  mayo: "D’kei ofrece un juego de dos collares Madre e Hija por $240. Crisaluna muestra una pulsera con madreperla a $166.38 más IVA.",
};

function supplierRegion(key) {
  return suppliers[key].region ?? "other";
}

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const html = value => String(value).replace(/[&<>"']/g, char => entities[char]);

function sourceLink(location, title) {
  if (!location) return "";
  const url = URL.parse(location);
  if (url?.protocol !== "https:") return "";
  return `<a href="${html(url.href)}">${title} <span aria-hidden="true">↗</span></a>`;
}

function shownPrice(item) {
  const quote = observed.get(item.id);
  if (!quote) return item.price;
  const minimum = priceFormat.format(quote.precio);
  if (quote.piezas > 1) {
    return `MXN ${minimum} por paquete · ${priceFormat.format(quote.precio / quote.piezas)} por unidad`;
  }
  return quote.precio_maximo > quote.precio
    ? `MXN ${minimum} a ${priceFormat.format(quote.precio_maximo)} según variante`
    : `MXN ${minimum} en la ficha`;
}

const signalsFor = item => item.signals ?? [item.signal];

function fillSelect(id, values, label) {
  for (const value of values) byId(id).add(new Option(label(value), value));
}

function renderCalendar() {
  byId("calendario").innerHTML = Object.entries(seasons).map(([key, season]) => `
    <button class="season-control" type="button" data-season="${key}" aria-pressed="${key === activeSeason}">
      <span>${season.date}</span><strong>${season.label}</strong>
    </button>`).join("");
}

function renderProducts(filtered) {
  if (!filtered.length) {
    const noLocalVolume = byId("region").value && byId("region").value !== "other" && byId("senal").value === "volume";
    byId("productos").innerHTML = noLocalVolume
      ? '<div class="card empty-evidence"><p>Faltan cifras de ventas públicas para esta zona.</p><button class="action" type="button" data-show-all-regions>Ver cifras de otras zonas</button></div>'
      : '<p class="card empty-evidence">No hay fichas con esos filtros. Prueba otra selección.</p>';
    return;
  }
  byId("productos").innerHTML = filtered.map(item => {
    const supplier = suppliers[item.supplier];
    const quote = observed.get(item.id);
    const remotePhoto = item.remotePhoto && URL.parse(item.remotePhoto);
    const photo = item.photo ? `fotos-proveedores/${item.photo}` : remotePhoto?.protocol === "https:" ? remotePhoto.href : "";
    const price = shownPrice(item);
    const seasonLabels = keys => keys.map(key => seasons[key].label).join(" / ");
    const suggested = item.seasons.filter(key => !item.listedSeasons?.includes(key));
    return `
    <article class="product source-product">
      ${photo ? `<figure><img src="${html(photo)}" alt="${html(item.name)}" loading="lazy" referrerpolicy="no-referrer"></figure>` : ""}
      <div>
        <p class="product-source">${html(supplier.name)} · ${signalsFor(item).map(key => labels[key]).join(" · ")}</p>
        <h3>${html(item.name)}</h3>
        ${supplier.location ? `<p class="supplier-location">${html(supplier.location)}</p>` : ""}
        ${item.material ? `<p>${html(item.material)}</p>` : ""}
        ${item.evidence ? `<p class="proof">${html(item.evidence)}</p>` : ""}
        ${item.listedSeasons?.length ? `<p class="suggested-season">Temporada publicada · ${seasonLabels(item.listedSeasons)}</p>` : ""}
        ${suggested.length && (activeSeason === "todas" || item.signals) ? `<p class="suggested-season">Para cotizar · ${seasonLabels(suggested)}</p>` : ""}
        ${price ? `<p class="proof card-price">${html(price)}</p>` : ""}
        ${quote?.conservada ? `<p>Último dato verificado · ${captureDate.format(new Date(quote.ingesta_utc))}</p>` : ""}
        ${item.availability ? `<p>${item.availability === "disponible" ? "Disponible en la captura" : "Agotado en la captura"}</p>` : ""}
        <div class="product-links">
          ${sourceLink(item.url, "Ver ficha")}
          ${sourceLink(item.evidenceUrl, "Ver listado")}
          ${(item.sources ?? []).map(source => sourceLink(source.url, source.tipo === "best" ? "Ver más vendidos" : "Ver colección")).join("")}
        </div>
      </div>
    </article>`;
  }).join("");
}

function render() {
  const season = seasons[activeSeason];
  const supplier = byId("proveedor").value;
  const region = byId("region").value;
  const zoneLabel = byId("region").selectedOptions[0].textContent;
  const piece = byId("pieza").value;
  const signal = byId("senal").value;
  const order = byId("orden").value;
  const filtered = products.filter(item => (activeSeason === "todas" || item.seasons.includes(activeSeason))
    && (!region || supplierRegion(item.supplier) === region)
    && (!supplier || item.supplier === supplier)
    && (!piece || item.type === piece)
    && (!signal || (signalsFor(item).includes(signal) && (signal !== "season" || !item.listedSeasons
      || activeSeason === "todas" || item.listedSeasons.includes(activeSeason)))));
  const priceValue = item => observed.get(item.id)?.precio ?? Infinity;
  if (order === "precio") filtered.sort((a, b) => priceValue(a) - priceValue(b));

  for (const button of byId("calendario").children) {
    button.setAttribute("aria-pressed", String(button.dataset.season === activeSeason));
  }
  byId("temporada-label").textContent = season.label;
  byId("recomendacion").textContent = region === "colima" ? localPicks[activeSeason] : region === "jalisco" ? regionalPicks[activeSeason] :
    region === "michoacan" ? "Compara la oferta de Michoacán" : season.pick;
  byId("motivo").textContent = region === "colima" ? localReasons[activeSeason] : region === "jalisco" ? regionalReasons[activeSeason] :
    region === "michoacan" ? "Aceves publica piezas en plata. ML Joyas organiza su oferta en colecciones para las tres fechas." : season.reason;
  const purchaseNotes = {
    colima: "Compara el mínimo de MXN $1,000 de ALTOR con el mayoreo desde 8 piezas de MAALVA. Confirma existencias, precio final y recolección.",
    jalisco: "Confirma mínimo, IVA y costo de entrega a Colima antes de comparar los precios de las fichas.",
    michoacan: "Pide precio de mayoreo y compara flete, disponibilidad y plazo de entrega a Colima.",
  };
  byId("pedido").textContent = purchaseNotes[region] ?? season.order;
  const seasonIds = { navidad: "navidad", febrero: "san_valentin", mayo: "dia_de_las_madres" };
  const sales = (report?.ventas_por_periodo ?? []).filter(period =>
    activeSeason === "todas" || period.temporada === seasonIds[activeSeason]);
  byId("cobertura-temporal").textContent = sales.length ? `${sales.length} periodos con reportes de ventas en Análisis`
    : "Faltan reportes con unidades para esta temporada";
  const count = filtered.length;
  const scope = `${count} ${count === 1 ? "ficha" : "fichas"} · ${zoneLabel} · ${season.label}`;
  byId("alcance").textContent = scope;
  byId("resultado").textContent = scope;

  byId("resumen-evidencia").innerHTML = Object.entries(labels).map(([key, label]) => {
    const total = filtered.filter(item => signalsFor(item).includes(key)
      && (key !== "season" || !item.listedSeasons || activeSeason === "todas" || item.listedSeasons.includes(activeSeason))).length;
    return `<div class="proof-row"><div><span>${label}</span><strong>${total}</strong></div>
      <span class="track" aria-hidden="true"><span class="bar" style="width:${count ? 100 * total / count : 0}%"></span></span></div>`;
  }).join("");
  renderProducts(filtered);
  renderDirectory(region);
}

function renderDirectory(region) {
  byId("directorio").innerHTML = Object.entries(suppliers)
    .filter(([key]) => !region || supplierRegion(key) === region)
    .map(([, supplier]) => `<article class="card">
      ${supplier.location ? `<p class="supplier-location">${html(supplier.location)}</p>` : ""}
      <h3>${html(supplier.name)}</h3><p>${html(supplier.description)}</p><p>${html(supplier.terms)}</p>
      ${sourceLink(supplier.url, "Ver proveedor")}
    </article>`).join("");
}

function refreshSuppliers() {
  const region = byId("region").value;
  const select = byId("proveedor");
  const current = select.value;
  select.replaceChildren(new Option("Todos los proveedores", ""));
  const keys = Object.keys(suppliers).filter(key => !region || supplierRegion(key) === region);
  fillSelect("proveedor", keys, key => suppliers[key].name);
  if (keys.includes(current)) select.value = current;
}

refreshSuppliers();
fillSelect("pieza", [...new Set(products.map(product => product.type))].sort(), value => value);
renderCalendar();
byId("region").addEventListener("change", () => {
  refreshSuppliers();
  render();
});
byId("productos").addEventListener("click", event => {
  if (!event.target.closest("[data-show-all-regions]")) return;
  byId("region").value = "";
  byId("pieza").value = "";
  refreshSuppliers();
  render();
  byId("region").focus();
});
for (const id of ["proveedor", "pieza", "senal", "orden"]) byId(id).addEventListener("change", render);
byId("calendario").addEventListener("click", event => {
  const button = event.target.closest("[data-season]");
  if (!button) return;
  activeSeason = button.dataset.season;
  render();
});
if (report?.capturado_utc) byId("fecha-captura").textContent =
  `Captura · ${captureDate.format(new Date(report.capturado_utc))}`;
render();
