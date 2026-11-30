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

  function showSales(card, rankings) {
    node(card, "h3", "Ventas de temporada por proveedor");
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
    const stats = node(section, "div", null, "research-summary");
    const sellers = Object.keys(report.precios_colima);
    for (const [amount, title] of [[quotes.length, "Precios capturados en Colima"], [sellers.length, "Proveedores locales"], [rankings.length, "Periodos con ventas medibles"]]) {
      const card = node(stats, "div", null, "card research-stat");
      node(card, "strong", amount);
      node(card, "p", title);
    }

    const grid = node(section, "div", null, "research-grid");
    const priceCard = node(grid, "article", null, "card research-card");
    node(priceCard, "h3", "¿Cuánto cuesta probar en Colima?");
    node(priceCard, "p", "Compara el rango y la mediana de los precios publicados. La tabla usa fichas sin paquete.");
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
      const summary = category.value ? report.precios_por_categoria[category.value] : report.precios_colima;
      body.replaceChildren();
      Object.entries(summary).forEach(([seller, values]) => {
        const row = node(body, "tr");
        const sourceCell = node(row, "th");
        sourceCell.scope = "row";
        link(sourceCell, seller, quotes.find(item => item.proveedor === seller).condiciones_url);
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
    if (rankings.length) showSales(demand, rankings);
    else node(demand, "h3", "¿Qué se vendió más y en qué fecha?");
    declarations.forEach(item => {
      node(demand, "p", item.temporada + " · Liderazgo declarado por " + item.proveedor, "research-scope");
      node(demand, "p", item.producto + ". La tienda lo identifica como su joya más regalada para esa fecha. Deja sin especificar unidades, año y mercado.");
      link(demand, "Leer la publicación del proveedor", item.url);
    });
    if (!rankings.length) {
      node(demand, "p", "Para Hadas, esta señal respalda cotizar un diseño personalizable. Falta confirmar con ventas fechadas qué modelo y cantidad convienen en Colima.");
      const initial = quotes.find(item => item.id === "maalva-inicial");
      if (initial && declarations.length) {
        const option = node(demand, "p", `Opción local a cotizar para la fecha. Dije de corazón con inicial de MAALVA · ${money.format(initial.precio)} publicado. `);
        link(option, "Ver la pieza", initial.url);
      }
    }
    if (report.reportes_incompletos.length) {
      node(demand, "p", `${report.reportes_incompletos.length} periodos con cobertura incompleta quedaron fuera del ranking.`);
    }

    const method = node(section, "details", null, "card research-method");
    node(method, "summary", "Cómo se obtuvo y se valida cada dato");
    node(method, "p", "El extractor consulta las fichas públicas permitidas por robots.txt y registra su URL, la fecha de ingesta y una huella SHA-256.");
    node(method, "p", "El ranking usa unidades de un mismo proveedor, canal, mercado y periodo completo. La participación se calcula sobre el total del reporte. El cambio porcentual requiere el periodo inmediatamente anterior, de igual duración.");
    node(method, "p", `${report.publicaciones.length} observaciones verificadas en el corte · ${report.fallos.length} solicitudes o extracciones fallidas.`);
  }
}
