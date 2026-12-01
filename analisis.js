"use strict";

{
  const report = window.analisisProveedores;
  const section = document.getElementById("analisis-contenido");
  const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
  const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

  function node(parent, tag, value, className) {
    const element = parent.appendChild(document.createElement(tag));
    if (value != null) element.textContent = value;
    if (className) element.className = className;
    return element;
  }

  function link(parent, title, location) {
    const url = new URL(location);
    if (["https:", "http:"].includes(url.protocol)) node(parent, "a", title).href = url.href;
  }

  function showPublicCounts() {
    const movement = window.conteosPublicos;
    const list = document.getElementById("movimiento-fichas");
    if (!movement) {
      node(list, "p", "Faltan conteos públicos por pieza.", "card");
      return;
    }
    const filters = {
      tipo: document.getElementById("movimiento-tipo"),
      fuente: document.getElementById("movimiento-fuente"),
      ocasion: document.getElementById("movimiento-ocasion"),
    };
    const types = [...new Set(movement.productos.map(item => item.tipo))].sort();
    types.forEach(type => filters.tipo.add(new Option(type, type)));
    Object.entries(movement.fuentes).forEach(([id, source]) => filters.fuente.add(new Option(source.nombre, id)));
    Object.entries(seasons).filter(([id]) => id !== "todas")
      .forEach(([id, season]) => filters.ocasion.add(new Option(season.label, id)));
    const date = captureDate.format(new Date(movement.consulta + "T12:00:00Z"));
    document.getElementById("movimiento-consulta").textContent = `Consulta web · ${date}`;

    function renderCounts() {
      const products = movement.productos.filter(item =>
        (!filters.tipo.value || item.tipo === filters.tipo.value)
        && (!filters.fuente.value || item.fuente === filters.fuente.value)
        && (!filters.ocasion.value || item.ocasiones.includes(filters.ocasion.value)));
      document.getElementById("movimiento-resultado").textContent = products.length === 1
        ? "1 ficha con cifra publicada" : `${products.length} fichas con cifra publicada`;
      list.replaceChildren();
      if (!products.length) node(list, "p", "Esta combinación aún no tiene fichas con conteos.", "card");
      for (const [id, source] of Object.entries(movement.fuentes)) {
        const matches = products.filter(item => item.fuente === id).sort((a, b) => b.minimo - a.minimo);
        if (!matches.length) continue;
        const group = node(list, "article", null, "card movement-group");
        node(group, "h3", source.nombre);
        node(group, "p", source.alcance);
        const rows = node(group, "ul", null, "movement-list");
        for (const item of matches) {
          const row = node(rows, "li", null, "movement-row");
          const count = node(row, "div", null, "movement-count");
          node(count, "strong", number.format(item.minimo) + "+");
          node(count, "p", "vendidos publicados");
          node(count, "p", item.presentacion);
          const details = node(row, "div", null, "movement-detail");
          node(details, "h4", item.nombre);
          node(details, "p", `${item.tipo} · ${item.id}`);
          node(details, "p", item.motivo, "movement-reason");
          const links = node(details, "div", null, "product-links");
          link(links, item.evidencia ? "Ver producto" : "Ver ficha con cifra", item.url);
          if (item.evidencia) link(links, "Ver listado con cifra", item.evidencia);
          const quote = observed.get(item.comparable);
          if (quote) {
            const local = node(details, "p", "Opción regional para cotizar. ");
            link(local, `${quote.producto} · ${quote.proveedor} · ${money.format(quote.precio)} MXN`, quote.url);
          }
        }
      }
    }

    Object.values(filters).forEach(filter => filter.addEventListener("change", renderCounts));
    renderCounts();
  }

  showPublicCounts();

  function showSales(card, rankings) {
    for (const period of rankings) {
      const group = node(card, "div", null, "research-rank");
      node(group, "h4", period.proveedor + " · " + period.temporada.replaceAll("_", " "));
      node(group, "p", `${period.mercado} · ${period.canal} · ${period.inicio} a ${period.fin}`);
      node(group, "p", `${number.format(period.total)} unidades en el reporte`);
      period.productos.slice(0, 5).forEach(product => {
        const row = node(group, "div", null, "research-row");
        node(row, "strong", `${product.puesto}. ${product.producto} · ${number.format(product.unidades)} unidades`);
        node(row, "p", number.format(product.participacion_pct) + " % del reporte");
        const bar = node(node(row, "div", null, "track"), "div", null, "bar");
        bar.style.width = product.participacion_pct + "%";
        const test = product.cambio_pct === null ? "Sin base comparable con ventas positivas" :
          `${number.format(product.cambio_pct)} % frente al periodo anterior de igual duración`;
        node(row, "p", test);
        link(row, "Fuente del reporte", product.fuente);
      });
    }
  }

  if (!report) {
    node(section, "p", "El tablero aún no tiene una captura del extractor.", "card");
  } else {
    const quotes = report.publicaciones.filter(item => item.tipo === "precio_catalogo");
    const declarations = report.publicaciones.filter(item => item.tipo === "lider_declarado");
    const rankings = report.ventas_por_periodo;
    const listings = report.listados ?? [];
    const stats = node(section, "div", null, "research-summary");
    const sellerQuotes = report.precios_por_proveedor ?? report.precios_colima;
    const sellers = Object.keys(sellerQuotes);
    for (const [amount, title] of [[quotes.length, "Fichas con precio público"], [sellers.length, "Proveedores con precios"], [rankings.length, "Periodos con reporte de ventas"]]) {
      const card = node(stats, "div", null, "card research-stat");
      node(card, "strong", amount);
      node(card, "p", title);
    }

    const salesCard = node(section, "article", null, "card research-card research-sales");
    salesCard.id = "ranking-ventas";
    node(salesCard, "h3", "Ranking por unidades vendidas");
    node(salesCard, "p", "Usa unidades netas por SKU de reportes de ventas con fechas, proveedor, canal y mercado.");
    if (rankings.length) showSales(salesCard, rankings);
    else node(salesCard, "p", "Faltan reportes con cifras para calcular los más vendidos por temporada.");
    if (report.reportes_incompletos.length) {
      node(salesCard, "p", `${report.reportes_incompletos.length} periodos con cobertura incompleta quedaron fuera del ranking.`);
    }

    const grid = node(section, "div", null, "research-grid");
    const priceCard = node(grid, "article", null, "card research-card");
    node(priceCard, "h3", "Precios por proveedor");
    node(priceCard, "p", "Rangos y medianas de los precios publicados por presentación sin paquete. Para fichas con variantes se toma el precio inicial.");
    const filter = node(priceCard, "label", "Tipo de pieza", "research-filter");
    const category = node(filter, "select");
    category.add(new Option("Todas las piezas", ""));
    Object.keys(report.precios_por_categoria ?? {}).forEach(key => category.add(new Option(key, key)));
    const table = node(priceCard, "table", null, "research-prices");
    const header = node(node(table, "thead"), "tr");
    ["Proveedor", "Fichas", "Rango MXN", "Mediana"].forEach(label => {
      node(header, "th", label).scope = "col";
    });
    const body = node(table, "tbody");
    function renderPriceStats() {
      const summary = category.value ? report.precios_por_categoria[category.value] : sellerQuotes;
      body.replaceChildren();
      Object.entries(summary).forEach(([seller, values]) => {
        const row = node(body, "tr");
        const sourceCell = node(row, "th");
        sourceCell.scope = "row";
        const sellerQuote = quotes.find(item => item.proveedor === seller);
        link(sourceCell, seller, sellerQuote.condiciones_url);
        if (sellerQuote.estado) node(sourceCell, "div", sellerQuote.estado);
        node(row, "td", values.precios_por_presentacion_individual);
        node(row, "td", values.minimo_mxn === null ? "—" :
          money.format(values.minimo_mxn) + " a " + money.format(values.maximo_mxn));
        node(row, "td", values.mediana_mxn === null ? "—" : money.format(values.mediana_mxn));
      });
    }
    category.addEventListener("change", renderPriceStats);
    renderPriceStats();
    const pack = quotes.find(item => item.id === "altor-paquete");
    if (pack) {
      const packageNote = node(priceCard, "p", `ALTOR publica ${money.format(pack.precio)} por ${pack.piezas} pulseras (${money.format(pack.precio / pack.piezas)} por pulsera). `);
      link(packageNote, "Ver paquete", pack.url);
    }

    const demand = node(grid, "article", null, "card research-card");
    node(demand, "h3", "Catálogos y publicaciones de tiendas");
    declarations.forEach(item => {
      node(demand, "p", item.temporada + " · Liderazgo declarado por " + item.proveedor, "research-scope");
      node(demand, "p", item.producto + ". La tienda lo identifica como su joya más regalada para esa fecha. Deja sin especificar unidades, año y mercado.");
      link(demand, "Leer la publicación del proveedor", item.url);
    });
    for (const listing of listings) {
      const items = quotes.filter(item => item.senales?.some(signal => signal.id === listing.id));
      const label = listing.senal === "best" ? "Lista de más vendidos" : listing.senal === "season"
        ? "Oferta etiquetada por temporada" : "Catálogo";
      const season = listing.temporada ? ` · ${seasons[listing.temporada].label}` : "";
      const caption = node(demand, "p", `${listing.proveedor} · ${label}${season} · ${items.length} fichas. `, "research-scope");
      link(caption, "Ver listado", listing.url);
    }
    const method = node(section, "details", null, "card research-method");
    node(method, "summary", "Cómo se obtuvo y se valida cada dato");
    node(method, "p", "El extractor consulta las fichas públicas permitidas por robots.txt y registra su URL, la fecha de ingesta y una huella SHA-256.");
    node(method, "p", "El ranking usa unidades de un mismo proveedor, canal, mercado y periodo completo. La participación se calcula sobre el total del reporte. El cambio porcentual requiere el periodo inmediatamente anterior, de igual duración.");
    const retained = report.publicaciones.filter(item => item.conservada).length;
    node(method, "p", `${report.publicaciones.length - retained} observaciones verificadas en el corte · ${retained} de cortes anteriores · ${report.fallos.length} consultas o extracciones fallidas.`);
    if (report.fallos.length) {
      const failures = new Map();
      for (const item of report.fallos) failures.set(item.proveedor, (failures.get(item.proveedor) ?? 0) + 1);
      node(method, "p", Array.from(failures, ([name, count]) => `${name} (${count})`).join(" · "));
    }
  }
}
