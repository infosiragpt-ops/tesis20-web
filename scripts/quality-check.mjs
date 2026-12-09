import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { CAREER_AREAS } from "../src/data/academic-directory.js";
import { OFFICES } from "../src/data/company.js";
import { COMPANY_DETAILS as COMPANY } from "./company-schema.mjs";
import { ACTIVE_THESIS_REPOSITORIES } from "../src/data/thesis-repositories.js";
import { CLASSIC_COLLECTION } from "../src/nido/cuentos/classic-collection.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteOrigin = "https://www.tesis20.com";
const failures = [];
let checks = 0;

const routeSpecs = [
  {
    path: "/",
    output: "dist/index.html",
    title: "Asesoría de tesis en Lima, Cajamarca y Trujillo | Tesis20",
    h1: "Asesoría y acompañamiento para tu tesis",
    content: ["Quiero orientación", "Diagnóstico inicial", "evidencias anonimizadas"],
    schemaType: "WebPage",
  },
  {
    path: "/servicios",
    output: "dist/servicios.html",
    title: "Servicios de asesoría académica | Tesis20",
    h1: "Elige el acompañamiento que necesitas",
    content: ["Artículo científico", "IBM SPSS", "Simulación de sustentación"],
    schemaType: "CollectionPage",
  },
  {
    path: "/carreras",
    output: "dist/carreras.html",
    title: "Carreras universitarias por áreas | Tesis20",
    h1: "Encuentra tu carrera por área de conocimiento",
    content: ["Ingeniería y tecnología", "Negocios, economía y gestión", "Catálogo internacional orientativo"],
    schemaType: "CollectionPage",
  },
  {
    path: "/docentes",
    output: "dist/docentes.html",
    title: "Asesores de tesis por carrera y especialidad | Tesis20",
    h1: "Un asesor para tu carrera y tu tema",
    content: [
      "Asesores por área de conocimiento",
      "Del planteamiento a la sustentación",
      "Solicitar asesor por WhatsApp",
      "IBM SPSS",
    ],
    schemaType: "CollectionPage",
  },
  {
    path: "/nido",
    output: "dist/nido.html",
    title: "Cuentos ilustrados con narración para niños | Tesis20 Nido",
    h1: "Cuentos para leer, escuchar y coleccionar",
    content: [
      "Explorar cuentos",
      "Kusi y la luna dormilona",
      "No necesitan saber leer",
    ],
    schemaType: "CollectionPage",
  },
  {
    path: "/evidencias",
    output: "dist/evidencias.html",
    title: "Evidencias y resultados académicos | Tesis20",
    h1: "Resultados que generan confianza",
    content: ["datos personales se ocultan", "capturas completas", "resultado reportado"],
    schemaType: "CollectionPage",
  },
  {
    path: "/contrato",
    output: "dist/contrato.html",
    title: "Contrato general de asesoría académica | Tesis20",
    h1: "Contrato general de asesoría académica",
    content: ["Descargar contrato en Word", "Descargar PDF", "responsabilidades", "conserva la autoría"],
    schemaType: "WebPage",
  },
  {
    path: "/recursos",
    output: "dist/recursos.html",
    title: "Buscador de tesis y recursos académicos | Tesis20",
    h1: "Recursos y repositorio de tesis",
    content: ["Tesis de mayor relevancia citada", "seis universidades", "OAI-PMH", "disertaciones"],
    schemaType: "CollectionPage",
  },
  {
    path: "/revista",
    output: "dist/revista.html",
    title: "Revista científica: publica tu artículo o tesis | Tesis20",
    h1: "Revista Científica Tesis20",
    content: ["revisión por pares doble ciego", "Normas para autores", "pagas solo si tu artículo es aceptado", "Envía tu manuscrito"],
    schemaType: "WebPage",
  },
  {
    path: "/servicios/articulo-cientifico",
    output: "dist/servicios/articulo-cientifico.html",
    title: "Asesoría para artículo científico | Tesis20",
    h1: "Asesoría para artículo científico",
    content: ["modelo PRISMA", "S/ 600", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/tesis-i-proyecto",
    output: "dist/servicios/tesis-i-proyecto.html",
    title: "Asesoría para proyecto de tesis | Tesis20",
    h1: "Asesoría para proyecto de tesis",
    content: ["Matriz de consistencia", "S/ 650", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/tesis-ii-titulacion",
    output: "dist/servicios/tesis-ii-titulacion.html",
    title: "Asesoría para tesis de titulación | Tesis20",
    h1: "Asesoría para tesis de titulación",
    content: ["Conclusiones y recomendaciones", "S/ 1200", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/suficiencia-profesional",
    output: "dist/servicios/suficiencia-profesional.html",
    title: "Trabajo de suficiencia profesional | Tesis20",
    h1: "Asesoría para trabajo de suficiencia profesional",
    content: ["Revisión de conclusiones, bibliografía y anexos", "S/ 1800", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/proyecto-tesis-ucv",
    output: "dist/servicios/proyecto-tesis-ucv.html",
    title: "Asesoría para proyecto de tesis UCV | Tesis20",
    h1: "Asesoría para proyecto de tesis en la UCV",
    content: ["Aspectos administrativos: recursos, presupuesto y cronograma", "S/ 800", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/tesis-maestria-ucv",
    output: "dist/servicios/tesis-maestria-ucv.html",
    title: "Asesoría para tesis de maestría UCV | Tesis20",
    h1: "Asesoría para tesis de maestría en la UCV",
    content: ["sustento epistemológico", "S/ 1600", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/rsl-ucv",
    output: "dist/servicios/rsl-ucv.html",
    title: "Asesoría para revisión sistemática (RSL) UCV | Tesis20",
    h1: "Asesoría para revisión sistemática de literatura (RSL) en la UCV",
    content: ["diagrama de flujo PRISMA", "S/ 700", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/ibm-spss-statistics",
    output: "dist/servicios/ibm-spss-statistics.html",
    title: "Análisis estadístico con IBM SPSS | Tesis20",
    h1: "Análisis estadístico con IBM SPSS",
    content: ["Orientación para interpretar y presentar resultados", "S/ 450", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/parafraseo-ia",
    output: "dist/servicios/parafraseo-ia.html",
    title: "Parafraseo para bajar el porcentaje de IA | Tesis20",
    h1: "Parafraseo para bajar el porcentaje de IA",
    content: ["Reescritura de los párrafos marcados como IA", "S/ 200", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
  {
    path: "/servicios/simulacion-sustentacion",
    output: "dist/servicios/simulacion-sustentacion.html",
    title: "Simulación de sustentación de tesis | Tesis20",
    h1: "Simulación de sustentación de tesis",
    content: ["Balotario referencial de preguntas del jurado", "S/ 250", "Solicitar"],
    schemaType: "WebPage",
    service: true,
  },
];

function check(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function canonicalFor(routePath) {
  return `${siteOrigin}${routePath === "/" ? "/" : routePath}`;
}

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

async function exists(relativePath) {
  try {
    await access(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function fileSize(relativePath) {
  return (await stat(path.join(root, relativePath))).size;
}

async function walk(directory, accept = () => true) {
  const absoluteDirectory = path.join(root, directory);
  if (!(await exists(directory))) return [];

  const entries = await readdir(absoluteDirectory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const relativePath = path.join(directory, entry.name);
      if (entry.isDirectory()) return walk(relativePath, accept);
      return accept(relativePath) ? [relativePath] : [];
    }),
  );

  return files.flat();
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function normalizeText(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function getAttribute(tag, attribute) {
  const match = tag.match(
    new RegExp(`\\b${escapeRegExp(attribute)}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`, "i"),
  );
  return match ? decodeHtml(match[1] ?? match[2] ?? match[3] ?? "") : null;
}

function getTags(html, tagName) {
  return html.match(new RegExp(`<${tagName}\\b[^>]*>`, "gi")) || [];
}

function getElementContents(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi"))].map(
    (match) => match[1],
  );
}

function getMetaContent(html, attribute, value) {
  const tag = getTags(html, "meta").find(
    (candidate) => getAttribute(candidate, attribute)?.toLowerCase() === value.toLowerCase(),
  );
  return tag ? getAttribute(tag, "content") : null;
}

function getLinkHref(html, rel, hreflang = null) {
  const tag = getTags(html, "link").find((candidate) => {
    const relations = (getAttribute(candidate, "rel") || "").toLowerCase().split(/\s+/);
    if (!relations.includes(rel.toLowerCase())) return false;
    return hreflang === null || getAttribute(candidate, "hreflang")?.toLowerCase() === hreflang.toLowerCase();
  });
  return tag ? getAttribute(tag, "href") : null;
}

function getJsonLdDocuments(html, documentName) {
  const documents = [];
  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi);

  for (const script of scripts) {
    const type = getAttribute(`<script ${script[1]}>`, "type");
    if (type?.toLowerCase() !== "application/ld+json") continue;
    try {
      documents.push(JSON.parse(decodeHtml(script[2]).trim()));
    } catch (error) {
      check(false, `${documentName} contiene JSON-LD inválido: ${error.message}`);
    }
  }

  return documents;
}

function flattenSchemaNodes(documents) {
  return documents.flatMap((document) => {
    if (Array.isArray(document)) return document.flatMap((item) => item?.["@graph"] || [item]);
    return document?.["@graph"] || [document];
  });
}

function hasSchemaType(node, expectedType) {
  const types = Array.isArray(node?.["@type"]) ? node["@type"] : [node?.["@type"]];
  return types.includes(expectedType);
}

function isValidImageSignature(extension, bytes) {
  const hex = bytes.toString("hex");
  if (extension === ".png") return hex.startsWith("89504e470d0a1a0a");
  if ([".jpg", ".jpeg"].includes(extension)) return hex.startsWith("ffd8ff");
  if (extension === ".webp") {
    return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  }
  if (extension === ".avif") return bytes.subarray(4, 12).toString("ascii") === "ftypavif";
  if (extension === ".svg") return bytes.toString("utf8", 0, 256).includes("<svg");
  return true;
}

function parseCsp(policy) {
  return new Map(
    policy
      .split(";")
      .map((directive) => directive.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...values] = directive.split(/\s+/);
        return [name.toLowerCase(), values];
      }),
  );
}

function extractSitemapEntries(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)].map((match) => {
    const block = match[1];
    return {
      loc: normalizeText(block.match(/<loc>([\s\S]*?)<\/loc>/i)?.[1] || ""),
      lastmod: normalizeText(block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i)?.[1] || ""),
    };
  });
}

function isInternalQaArtifact(relativePath) {
  const normalized = relativePath.split(path.sep).join("/").replace(/^dist\//, "");
  return /(^|\/)qa(?:[-/]|\.|$)/i.test(normalized);
}

const index = await read("index.html");
const robots = await read("public/robots.txt");
const sitemapPath = (await exists("dist/sitemap.xml")) ? "dist/sitemap.xml" : "public/sitemap.xml";
const sitemap = await read(sitemapPath);
const manifestText = await read("public/site.webmanifest");
const serviceWorker = await read("public/sw.js");
const vercelText = await read("vercel.json");
const appSource = await read("src/App.jsx");
const nidoGamesSource = await read("src/nido/nido-games.jsx");
const nidoFocusStyles = await read("src/nido/nido-focus.css");
const thesisIndexText = await read("public/data/theses-index.json");
const thesisIndex = JSON.parse(thesisIndexText);
const manifest = JSON.parse(manifestText);
const vercel = JSON.parse(vercelText);

// Metadatos base y host canónico.
check(index.includes('rel="canonical" href="https://www.tesis20.com/"'), "El canonical base debe usar https://www.tesis20.com/.");
check(index.includes('property="og:url" content="https://www.tesis20.com/"'), "Open Graph debe declarar la URL pública con www.");
check(!index.includes("https://tesis20.com"), "index.html todavía contiene URLs absolutas sin www.");
check(!index.includes("api.whatsapp.com\" crossorigin") && !index.includes('rel="dns-prefetch" href="https://api.whatsapp.com"'), "No se debe abrir una conexión anticipada a WhatsApp.");
check(robots.includes("Sitemap: https://www.tesis20.com/sitemap.xml"), "robots.txt debe apuntar al sitemap canónico con www.");
check(!/^\s*Disallow:\s*\/\s*$/im.test(robots), "robots.txt no debe bloquear el sitio completo.");
check(
  !nidoGamesSource.includes("requestFullscreen"),
  "Los juegos de Nido no deben forzar pantalla completa al abrir una ruta.",
);
check(
  nidoGamesSource.includes("dialog.showModal()") &&
    nidoGamesSource.includes('dialog.setAttribute("open", "")') &&
    nidoFocusStyles.includes("position: fixed"),
  "La apertura de juegos de Nido debe conservar el diálogo modal y su fallback visible.",
);
// El catálogo de carreras es la única fuente del directorio académico.
const listedCareers = new Set(CAREER_AREAS.flatMap((area) => area.careers));
check(listedCareers.size >= 200, "El catálogo de carreras debe conservar al menos 200 carreras orientativas.");
check(
  CAREER_AREAS.every((area) => area.id && area.name && area.description && area.careers.length > 0),
  "Cada área de conocimiento debe declarar id, nombre, descripción y carreras.",
);
check(
  !(await exists("src/teacher-portrait.js")) && !(await exists("public/assets/docentes")),
  "El directorio de perfiles sintéticos fue retirado: no deben volver sus retratos ni su runtime.",
);

// El repositorio piloto solo admite tesis validadas por metadatos interoperables.
const allowedThesisLevels = new Set(["bachelor", "master", "doctoral", "thesis"]);
const activeThesisSourceIds = new Set(ACTIVE_THESIS_REPOSITORIES.map((repository) => repository.id));
check(thesisIndex.version === 1, "El índice de tesis debe declarar su versión de esquema.");
check(
  thesisIndex.methodology.includes("OAI-PMH") && thesisIndex.methodology.includes("dc:type/COAR"),
  "El índice debe documentar su validación OAI-PMH y dc:type/COAR.",
);
check(
  Array.isArray(thesisIndex.records) && thesisIndex.records.length >= 200,
  "El índice piloto debe contener al menos 200 tesis verificadas.",
);
check(
  Buffer.byteLength(thesisIndexText) <= 210 * 1024,
  "El índice piloto de tesis supera 210 KiB.",
);
check(
  new Set(thesisIndex.records.map((record) => record.id)).size === thesisIndex.records.length &&
    new Set(thesisIndex.records.map((record) => record.u.replace(/\/$/, ""))).size === thesisIndex.records.length,
  "El índice de tesis contiene IDs o enlaces duplicados.",
);
check(
  thesisIndex.records.every((record) =>
    typeof record.t === "string" &&
    record.t.length >= 8 &&
    Array.isArray(record.a) &&
    Array.isArray(record.k) &&
    allowedThesisLevels.has(record.l) &&
    activeThesisSourceIds.has(record.s) &&
    /^https:\/\//.test(record.u) &&
    !/\.pdf(?:$|[?#])/i.test(record.u) &&
    (!record.d || record.d.length <= 220)
  ),
  "Cada tesis debe conservar metadatos compactos, fuente activa y enlace institucional seguro.",
);
check(
  thesisIndex.records.every((record) =>
    !/(artículo científico|informe por servicios profesionales|monografía|proyectos? profesionales|trabajo académico|trabajo de investigación|trabajo de suficiencia profesional)/i.test(record.t)
  ),
  "El índice contiene documentos excluidos que no deben presentarse como tesis.",
);
check(
  thesisIndex.records.every((record) =>
    !/(artículo científico|informe por servicios profesionales|monografía|proyectos? profesionales|trabajo académico|trabajo de suficiencia profesional)/i.test(record.d || "")
  ),
  "El resumen del índice delata documentos que no son tesis.",
);

// El sitemap debe describir exactamente las páginas indexables que entrega el build.
const sitemapEntries = extractSitemapEntries(sitemap);
const expectedCanonicalUrls = routeSpecs.filter((route) => route.indexable !== false).map((route) => canonicalFor(route.path));
const sitemapLocations = sitemapEntries.map((entry) => entry.loc);
check(sitemapEntries.length === expectedCanonicalUrls.length, `sitemap.xml debe contener exactamente ${expectedCanonicalUrls.length} URLs indexables.`);
check(new Set(sitemapLocations).size === sitemapLocations.length, "sitemap.xml contiene URLs duplicadas.");
for (const canonicalUrl of expectedCanonicalUrls) {
  check(sitemapLocations.includes(canonicalUrl), `Falta ${canonicalUrl} en sitemap.xml.`);
}
for (const entry of sitemapEntries) {
  check(expectedCanonicalUrls.includes(entry.loc), `sitemap.xml contiene una URL no publicada o no canónica: ${entry.loc || "(vacía)"}.`);
  check(!/[?#]/.test(entry.loc), `La URL ${entry.loc} del sitemap no debe contener query ni fragmento.`);
  check(/^\d{4}-\d{2}-\d{2}$/.test(entry.lastmod), `lastmod inválido para ${entry.loc}: ${entry.lastmod || "(vacío)"}.`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.lastmod)) {
    const modified = Date.parse(`${entry.lastmod}T00:00:00Z`);
    check(Number.isFinite(modified) && modified <= Date.now() + 86_400_000, `lastmod no puede estar en el futuro para ${entry.loc}.`);
  }
}
check(!sitemap.includes("https://tesis20.com"), "sitemap.xml todavía contiene URLs sin www.");

// PWA y recursos de navegación.
check(manifest.id === "/" && manifest.start_url === "/" && manifest.scope === "/", "El manifest debe mantener id, inicio y alcance en la raíz.");
check(manifest.theme_color === "#F8CF70" && getMetaContent(index, "name", "theme-color") === manifest.theme_color, "La web y la PWA deben usar el amarillo de la cabecera de vidrio.");
check(manifest.background_color === "#F5BD42", "El fondo de inicio de la PWA debe conservar el amarillo oficial.");
check(Array.isArray(manifest.icons) && manifest.icons.length >= 2, "El manifest debe incluir iconos PNG y SVG.");
check(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3, "El manifest debe ofrecer accesos directos a las rutas principales.");

const precacheBlock = serviceWorker.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/)?.[1] || "";
check(serviceWorker.includes("networkFirstNavigation") && serviceWorker.includes("staleWhileRevalidate"), "El service worker debe implementar estrategias de red y caché.");
check(!/\.(?:mp3|pdf)/i.test(precacheBlock), "El service worker no debe precargar audios ni PDF pesados.");
check(serviceWorker.includes("MAX_RUNTIME_ENTRIES"), "El service worker debe limitar el crecimiento de la caché dinámica.");

// La configuración de alojamiento debe servir HTML estático por ruta y un 404 real.
const globalHeaderRule = (vercel.headers || []).find((rule) => rule.source === "/(.*)");
const globalHeaders = new Map(
  (globalHeaderRule?.headers || []).map((header) => [header.key.toLowerCase(), String(header.value)]),
);
const genericSpaRewrite = (vercel.rewrites || []).find(
  (rule) => /^\/?\(\.\*\)$/.test(rule.source) && /\/index\.html$/.test(rule.destination),
);
check(vercel.cleanUrls === true, "Vercel debe activar cleanUrls para servir /servicios desde servicios.html.");
check(!genericSpaRewrite, "El fallback global hacia index.html genera soft-404; publica 404.html y elimina ese rewrite.");
check(globalHeaders.has("x-content-type-options") && globalHeaders.has("referrer-policy") && globalHeaders.has("permissions-policy"), "Faltan cabeceras básicas de estabilidad y privacidad.");
check(JSON.stringify(vercel).includes("max-age=31536000, immutable"), "Los bundles con hash necesitan caché inmutable.");

// CSP: se valida una política compatible, nunca su ausencia.
const cspPolicy = globalHeaders.get("content-security-policy") || "";
const csp = parseCsp(cspPolicy);
check(Boolean(cspPolicy), "Falta Content-Security-Policy en las cabeceras globales.");
const requiredCspSources = [
  ["default-src", "'self'"],
  ["script-src", "'self'"],
  ["style-src", "'self'"],
  ["img-src", "'self'"],
  ["font-src", "'self'"],
  ["media-src", "'self'"],
  ["connect-src", "'self'"],
  ["base-uri", "'self'"],
  ["frame-ancestors", "'self'"],
  ["object-src", "'none'"],
];
for (const [directive, source] of requiredCspSources) {
  check(csp.get(directive)?.includes(source), `CSP debe incluir ${directive} ${source}.`);
}
check(!cspPolicy.includes("'unsafe-eval'"), "CSP no debe permitir unsafe-eval.");
check(![...csp.values()].flat().includes("*"), "CSP no debe incluir orígenes comodín.");
const inlineStylesAllowed = csp.get("style-src")?.includes("'unsafe-inline'") || csp.get("style-src-attr")?.includes("'unsafe-inline'");
check(!/style\s*=\s*\{\{/m.test(appSource) || inlineStylesAllowed, "La CSP debe permitir los estilos inline usados por React mediante style-src o style-src-attr.");

// Todas las referencias locales del código deben existir antes de compilar.
const sourceFiles = [
  "index.html",
  "public/site.webmanifest",
  "public/sw.js",
  ...(await walk("src", (file) => /\.(?:js|jsx|css|json)$/.test(file))),
];
const referencedAssets = new Set();
const assetPattern = /["'(]\/((?:assets|downloads)\/[^"'()\s?#]+)/g;

for (const sourceFile of sourceFiles) {
  const contents = await read(sourceFile);
  for (const match of contents.matchAll(assetPattern)) referencedAssets.add(match[1]);
}
for (const asset of referencedAssets) {
  check(await exists(path.join("public", asset)), `El recurso referenciado /${asset} no existe en public/.`);
}

// La galería solicitada muestra 15 imágenes sin presentar las repeticiones como 15 casos distintos.
check(/const\s+GRADE_GALLERY_SIZE\s*=\s*15\s*;/.test(appSource), "La galería de calificaciones debe contener 15 imágenes.");
check(/Galería de \{GRADE_GALLERY_SIZE\} imágenes organizada con 5 capturas anonimizadas/.test(appSource) && /const GRADE_GALLERY_SIZE = 15;/.test(appSource), "La galería debe explicar que las 15 imágenes se organizan a partir de 5 capturas.");
const gradeImageSources = [...appSource.matchAll(/(?:image|src):\s*["'](\/assets\/grade-results\/[^"']+)["']/g)].map((match) => match[1]);
check(gradeImageSources.length > 0, "No se encontraron evidencias de calificaciones declaradas.");
check(new Set(gradeImageSources).size === gradeImageSources.length, "Las rutas de evidencias de calificaciones deben ser únicas.");
const evidenceSources = [...appSource.matchAll(/src:\s*["'](\/assets\/evidence\/[^"']+)["']/g)].map((match) => match[1]);
check(evidenceSources.length > 0, "No se encontraron evidencias agrupadas declaradas.");
check(new Set(evidenceSources).size === evidenceSources.length, "Una misma captura no debe publicarse en varios grupos de evidencias.");

const sourceImages = await walk("public/assets", (file) => /\.(?:avif|png|jpe?g|webp|svg)$/i.test(file));
for (const imageFile of sourceImages) {
  const bytes = await readFile(path.join(root, imageFile));
  check(isValidImageSignature(path.extname(imageFile).toLowerCase(), bytes), `${imageFile} no coincide con su extensión declarada.`);
}

// A partir de aquí se verifica el artefacto que realmente se despliega.
check(await exists("dist"), "Falta dist/. Ejecuta la compilación antes del control de calidad.");
const distFiles = await walk("dist");
const leakedQaFiles = distFiles.filter(isInternalQaArtifact);
check(!leakedQaFiles.length, `El build contiene artefactos QA internos: ${leakedQaFiles.join(", ") || "ninguno"}.`);
check(await exists("dist/404.html"), "La compilación debe incluir dist/404.html para responder rutas desconocidas.");
check(await exists("dist/sw.js"), "La compilación no incluyó sw.js.");
check(await exists("dist/site.webmanifest"), "La compilación no incluyó site.webmanifest.");

const routeDocuments = new Map();
for (const route of routeSpecs) {
  const outputExists = await exists(route.output);
  check(outputExists, `La compilación no generó ${route.output} para ${route.path}.`);
  if (!outputExists) continue;

  const html = await read(route.output);
  routeDocuments.set(route.path, html);
  const canonicalUrl = canonicalFor(route.path);
  const titles = getElementContents(html, "title").map(normalizeText);
  const headings = getElementContents(html, "h1").map(normalizeText);
  const visibleText = normalizeText(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " "),
  );
  const description = getMetaContent(html, "name", "description") || "";
  const robotsMeta = getMetaContent(html, "name", "robots") || "";
  const jsonLdDocuments = getJsonLdDocuments(html, route.output);
  const schemaNodes = flattenSchemaNodes(jsonLdDocuments);

  check(/<html\b[^>]*\blang=["']es-PE["']/i.test(html), `${route.output} debe declarar lang="es-PE".`);
  check(titles.length === 1 && titles[0] === route.title, `${route.output} debe tener un único title exacto: “${route.title}”.`);
  check(headings.length === 1 && headings[0].toLocaleLowerCase("es") === route.h1.toLocaleLowerCase("es"), `${route.output} debe tener un único H1 exacto: “${route.h1}”.`);
  check(getLinkHref(html, "canonical") === canonicalUrl, `${route.output} debe declarar canonical ${canonicalUrl}.`);
  check(getLinkHref(html, "alternate", "es-PE") === canonicalUrl, `${route.output} debe declarar hreflang es-PE hacia su canonical.`);
  check(getLinkHref(html, "alternate", "x-default") === canonicalUrl, `${route.output} debe declarar hreflang x-default hacia su canonical.`);
  check(getMetaContent(html, "property", "og:url") === canonicalUrl, `${route.output} debe declarar og:url ${canonicalUrl}.`);
  check(getMetaContent(html, "property", "og:title") === route.title, `${route.output} debe alinear og:title con title.`);
  check(getMetaContent(html, "name", "twitter:title") === route.title, `${route.output} debe alinear twitter:title con title.`);
  check(description.length >= 80 && description.length <= 180, `${route.output} necesita una meta description de 80 a 180 caracteres (actual: ${description.length}).`);
  if (route.indexable === false) {
    check(/\bnoindex\b/i.test(robotsMeta), `${route.output} debe mantenerse fuera de buscadores mientras use perfiles sintéticos.`);
  } else {
    check(/\bindex\b/i.test(robotsMeta) && !/\bnoindex\b/i.test(robotsMeta), `${route.output} debe ser indexable.`);
  }
  check(/<main\b/i.test(html), `${route.output} debe contener contenido semántico dentro de <main>.`);
  check(visibleText.length >= 350, `${route.output} debe entregar contenido útil sin depender de ejecutar JavaScript.`);
  for (const text of route.content) {
    check(visibleText.toLocaleLowerCase("es").includes(text.toLocaleLowerCase("es")), `${route.output} no contiene el texto crítico “${text}”.`);
  }
  check(jsonLdDocuments.length > 0, `${route.output} debe incluir JSON-LD renderizado en el HTML.`);
  check(schemaNodes.some((node) => hasSchemaType(node, "Organization")), `${route.output} debe incluir Organization en JSON-LD.`);
  check(schemaNodes.some((node) => hasSchemaType(node, route.schemaType) && node.url === canonicalUrl), `${route.output} debe incluir ${route.schemaType} con URL canónica.`);
  check(schemaNodes.some((node) => hasSchemaType(node, "BreadcrumbList")), `${route.output} debe incluir BreadcrumbList.`);
  // Datos de la empresa: RUC y oficinas en el JSON-LD de todas las páginas y,
  // salvo en Nido (pie propio), también a la vista en el pie.
  const organizationNode = schemaNodes.find(
    (node) => hasSchemaType(node, "Organization") && node["@id"] === `${siteOrigin}/#organization`,
  );
  check(organizationNode?.taxID === COMPANY.ruc, `${route.output} debe declarar el RUC de Tesis20 (taxID) en Organization.`);
  for (const office of OFFICES) {
    const place = organizationNode?.location?.find((node) => node.address?.addressLocality === office.city);
    check(Boolean(place), `${route.output} debe declarar la oficina de ${office.city} en Organization.location.`);
    check(
      (place?.address?.streetAddress || "") === office.street,
      `${route.output} publica una dirección distinta de la registrada para la oficina de ${office.city}.`,
    );
    if (route.path !== "/nido") {
      check(
        visibleText.includes(office.street || office.city),
        `${route.output} debe mostrar la oficina de ${office.city} en el pie.`,
      );
    }
  }
  if (route.path !== "/nido") {
    check(visibleText.includes(`RUC ${COMPANY.ruc}`), `${route.output} debe mostrar el RUC de Tesis20 en el pie.`);
  }
  if (route.path === "/servicios") {
    check(schemaNodes.some((node) => hasSchemaType(node, "ItemList")), "dist/servicios.html debe incluir el catálogo ItemList.");
  }
  if (route.path === "/contrato") {
    const contractNode = schemaNodes.find((node) => hasSchemaType(node, "DigitalDocument"));
    check(Boolean(contractNode), "dist/contrato.html debe describir el contrato como DigitalDocument.");
    check(
      typeof contractNode?.url === "string" && contractNode.url.endsWith(".docx"),
      "dist/contrato.html debe priorizar la URL Word del contrato en DigitalDocument.",
    );
  }
  if (route.path === "/recursos") {
    check(schemaNodes.some((node) => hasSchemaType(node, "ItemList")), "dist/recursos.html debe describir los documentos como ItemList.");
  }
  if (route.path === "/revista") {
    const journalNode = schemaNodes.find((node) => hasSchemaType(node, "Periodical"));
    check(
      journalNode?.name === "Revista Científica Tesis20" &&
        /creativecommons\.org\/licenses\/by\/4\.0/.test(journalNode?.license || "") &&
        journalNode?.publisher?.["@id"] === `${siteOrigin}/#organization`,
      "dist/revista.html debe describir la revista como Periodical con licencia CC BY 4.0 y la editorial Tesis20.",
    );
    check(schemaNodes.some((node) => hasSchemaType(node, "FAQPage")), "dist/revista.html debe describir sus preguntas frecuentes como FAQPage.");
    // Nunca anunciarla como indexada mientras no lo esté (publicidad engañosa).
    check(
      visibleText.includes("todavía no está indexada en bases como Scopus") && !/\bindexada en Scopus\b/i.test(visibleText.replace("todavía no está indexada en bases como Scopus", "")),
      "dist/revista.html debe decir con claridad que la revista todavía no está indexada (Scopus, SciELO, Latindex…).",
    );
  }
  if (route.path === "/docentes") {
    check(
      !/no es una persona real|Imagen sintética|perfiles demostrativos/i.test(html),
      "dist/docentes.html no debe volver a publicar perfiles sintéticos.",
    );
    check(schemaNodes.some((node) => hasSchemaType(node, "FAQPage")), "dist/docentes.html debe describir sus preguntas frecuentes como FAQPage.");
  }
  if (route.service) {
    const serviceNode = schemaNodes.find((node) => hasSchemaType(node, "Service"));
    check(Boolean(serviceNode), `${route.output} debe describir el servicio con JSON-LD Service.`);
    check(serviceNode?.offers && hasSchemaType(serviceNode.offers, "Offer"), `${route.output} debe incluir una oferta en PEN dentro del JSON-LD Service.`);
    check(serviceNode?.offers?.priceCurrency === "PEN", `${route.output} debe declarar priceCurrency PEN.`);
  }
}

// Datos legales: un RUC o DNI mal tipeado no debe llegar al contrato ni al pie.
const rucDigits = COMPANY.ruc.split("").map(Number);
const rucWeights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
const rucRemainder = 11 - (rucWeights.reduce((sum, weight, position) => sum + weight * rucDigits[position], 0) % 11);
const rucCheckDigit = rucRemainder === 10 ? 0 : rucRemainder === 11 ? 1 : rucRemainder;
check(/^(?:10|15|17|20)\d{9}$/.test(COMPANY.ruc) && rucCheckDigit === rucDigits[10], "El RUC de Tesis20 no supera la validación del dígito verificador.");
check(/^\d{8}$/.test(COMPANY.representativeDni), "El DNI del representante debe tener 8 dígitos.");

// El contrato (web, Word y PDF) sale de contract-template.json: debe decir lo
// mismo que data/company.js, que alimenta el pie y los datos estructurados.
const contractTemplate = JSON.parse(await read("src/data/contract-template.json"));
const contractProvider = Object.fromEntries(
  (contractTemplate.parties?.[0]?.fields || []).map((field) => [field.label, field.value]),
);
const contractSignature = Object.fromEntries(
  (contractTemplate.signatures?.[0]?.fields || []).map((field) => [field.label, field.value]),
);
check(contractProvider.RUC === COMPANY.ruc && contractSignature.RUC === COMPANY.ruc, "El contrato debe llevar el RUC de Tesis20 en los datos del prestador y en la firma.");
check(
  contractProvider.Representante === COMPANY.representative && contractSignature.Nombre === COMPANY.representative,
  "El contrato debe llevar el nombre del representante en los datos del prestador y en la firma.",
);
check(
  contractProvider["DNI del representante"] === COMPANY.representativeDni && contractSignature.DNI === COMPANY.representativeDni,
  "El contrato debe llevar el DNI del representante en los datos del prestador y en la firma.",
);
check(
  (contractProvider.Domicilio || "").startsWith(`${COMPANY.domicile.street}, ${COMPANY.domicile.district}`),
  "El domicilio del contrato debe coincidir con el publicado en el pie.",
);
check(
  (contractTemplate.parties?.[1]?.fields || []).every((field) => field.value === ""),
  "Los datos del cliente deben quedar en blanco en el modelo de contrato.",
);
check(contractTemplate.clauses?.length === 12, "El modelo de contrato debe conservar sus 12 cláusulas.");
for (const office of OFFICES) {
  const contractOffice = (contractTemplate.offices?.items || []).find((item) => item.city === office.city);
  check(
    Boolean(contractOffice) && (!office.street || contractOffice.address === office.street),
    `El contrato debe listar la oficina de ${office.city} con la misma dirección que el pie.`,
  );
}
const contractPageSource = await read("src/contract-page.jsx");
check(
  /contractTemplate\.parties\.map/.test(contractPageSource) && /contractTemplate\.offices\.items\.map/.test(contractPageSource),
  "La página del contrato debe mostrar los datos de las partes y las oficinas del modelo.",
);
check(
  /OFFICES\.map/.test(appSource) && /COMPANY\.ruc/.test(appSource),
  "El pie debe mostrar las oficinas y el RUC desde data/company.js.",
);
// Firmas: cada parte tiene su línea de firma y su recuadro de huella. La firma
// y la huella del prestador son opcionales (el modelo público puede ir sin
// firmar); si el modelo las declara, los archivos deben existir en public/ y
// solo el prestador puede venir firmado.
check(
  /contract-signature__sign/.test(contractPageSource) && /Huella digital/.test(contractPageSource),
  "El bloque de firmas del contrato debe ofrecer la línea de firma y el recuadro de la huella digital.",
);
const [providerSignature, ...otherSignatures] = contractTemplate.signatures || [];
for (const key of ["signatureImage", "fingerprintImage"]) {
  const declared = providerSignature?.[key];
  if (declared) {
    check(
      /^\/assets\/[\w./-]+\.png$/.test(declared) && (await exists(path.join("public", declared))),
      `El contrato declara ${key} (${declared}): debe ser un PNG bajo /assets/ que exista en public/ (Word no admite WebP).`,
    );
  }
  check(
    otherSignatures.every((signature) => !signature[key]),
    `Solo el prestador puede traer ${key} en el modelo de contrato: el cliente firma su copia.`,
  );
}
// 2026-12: la firma y la huella reales del prestador se retiraron del modelo
// público (con ellas, cualquiera podía armar un Word «firmado por la empresa»)
// y no deben volver. La copia firmada de un cliente se genera aparte, fuera
// del repositorio, con --signature --fingerprint --output.
check(
  !providerSignature?.signatureImage && !providerSignature?.fingerprintImage,
  "El modelo público del contrato no debe traer la firma ni la huella del prestador (signatureImage / fingerprintImage): genera la copia firmada aparte, fuera del repositorio, con --signature --fingerprint --output.",
);
// Si algún día se publican, la firma y la huella no deben llegar a los buscadores.
check(
  vercel.headers.some(
    (rule) =>
      rule.source === "/assets/contrato/(.*)" &&
      rule.headers.some((header) => header.key === "X-Robots-Tag" && /noindex/.test(header.value)),
  ),
  "vercel.json debe servir /assets/contrato/ (firma y huella del contrato) con X-Robots-Tag noindex.",
);
check(
  /^Disallow:\s*\/assets\/contrato\/\s*$/m.test(robots),
  "robots.txt debe excluir /assets/contrato/ (firma y huella del contrato) de los buscadores.",
);
// Las descargas van con el modelo. Sin firma declarada no pueden traer imágenes
// (sería una copia firmada publicada por descuido: el repositorio y la web son
// públicos) ni puede quedar la carpeta de la firma en public/ o dist/; con
// firma declarada, el Word y el PDF deben traerla.
const contractIsSigned = Boolean(providerSignature?.signatureImage || providerSignature?.fingerprintImage);
const contractDownloadHasImages = {
  docx: (bytes) => bytes.includes("word/media/"),
  pdf: (bytes) => /\/Subtype\s*\/Image/.test(bytes.toString("latin1")),
};
for (const directory of ["public", "dist"]) {
  for (const [extension, hasImages] of Object.entries(contractDownloadHasImages)) {
    const download = `${directory}/downloads/contrato-general-asesoria-academica-tesis20.${extension}`;
    if (!(await exists(download))) continue;
    check(
      hasImages(await readFile(path.join(root, download))) === contractIsSigned,
      contractIsSigned
        ? `${download} no trae la firma que declara el modelo: regenera las descargas del contrato.`
        : `${download} trae imágenes (firma o huella) aunque el modelo va sin firmar: regenera las descargas sin --signature ni --fingerprint.`,
    );
  }
  if (!contractIsSigned) {
    check(
      !(await exists(`${directory}/assets/contrato`)),
      `${directory}/assets/contrato existe aunque el modelo no declara firma ni huella: esas imágenes no se publican sin declararlas.`,
    );
  }
}

// Inicio se publica con el hero ya dibujado (el mismo <Hero /> de React,
// renderizado por scripts/home-hero-prerender.mjs): titular, botón y foto se
// ven con el primer pintado, sin esperar a que arranque la app.
const homeDocument = routeDocuments.get("/") || "";
const heroSource = await read("src/home-sections.jsx");
const heroSrcset = heroSource.match(/const HERO_PHOTO_SRCSET = "([^"]+)"/)?.[1] || "";
const heroSizes = heroSource.match(/const HERO_PHOTO_SIZES = "([^"]+)"/)?.[1] || "";
check(
  /data-seo-shell="home">[\s\S]*?<main id="main-content">\s*<section class="hero" id="inicio"/.test(homeDocument),
  "dist/index.html debe publicar el hero de Inicio ya renderizado como primer bloque de <main>.",
);
check(
  /<h1 id="hero-title">/.test(homeDocument) && /class="whatsapp-button[^"]*" href="https:\/\/api\.whatsapp\.com\/send\?phone=51918714054/.test(homeDocument),
  "El hero prerenderizado de Inicio debe incluir el titular y el botón de WhatsApp funcional.",
);
check(
  Boolean(heroSrcset && heroSizes) &&
    homeDocument.includes(`imagesrcset="${heroSrcset}"`) &&
    homeDocument.includes(`imagesizes="${heroSizes}"`) &&
    homeDocument.includes(`srcSet="${heroSrcset}"`),
  "La precarga de la foto del hero (index.html) debe usar el mismo srcset y sizes que <Hero />.",
);
check(
  /\[data-seo-shell\] \.hero \*[^{]*\{animation-play-state:paused!important\}/.test(homeDocument),
  "Las animaciones del hero prerenderizado deben quedar en pausa hasta que monte la app (sin salto al reemplazarlo).",
);

// Las páginas con chunk propio se precargan antes de montar: si montan con el
// <main> provisional, el pie aparece bajo la cabecera y salta (CLS ~0.9).
const routeModulesSource = await read("src/route-modules.js");
for (const [path, chunk] of [
  ["/contrato", "contract-page"],
  ["/recursos", "resources-page"],
  ["/carreras", "academic-directory-pages"],
  ["/docentes", "advisors-page"],
  ["/revista", "journal-page"],
]) {
  check(
    new RegExp(`"${path}":\\s*load[A-Za-z]+Page`).test(routeModulesSource),
    `src/route-modules.js debe precargar el chunk de ${path} antes del primer render.`,
  );
  check(
    new RegExp(`<link rel="modulepreload" crossorigin href="/build-assets/${chunk}-[^"]+\\.js">`).test(routeDocuments.get(path) || ""),
    `El HTML de ${path} debe precargar su chunk (${chunk}) en paralelo con el bundle principal.`,
  );
}

if (await exists("dist/404.html")) {
  const notFoundHtml = await read("dist/404.html");
  const notFoundTitle = getElementContents(notFoundHtml, "title").map(normalizeText);
  const notFoundHeadings = getElementContents(notFoundHtml, "h1").map(normalizeText);
  const notFoundRobots = getMetaContent(notFoundHtml, "name", "robots") || "";
  check(notFoundTitle.length === 1 && notFoundTitle[0] === "Página no encontrada | Tesis20", "404.html debe tener un title específico.");
  check(notFoundHeadings.length === 1 && notFoundHeadings[0] === "Esta página no está disponible", "404.html debe tener un único H1 explicativo.");
  check(/\bnoindex\b/i.test(notFoundRobots), "404.html debe declarar noindex.");
  check(notFoundHtml !== routeDocuments.get("/"), "404.html no puede ser una copia de la portada.");
}

// Enlaces internos críticos y destinos reales.
const routeByPath = new Map(routeSpecs.map((route) => [route.path, route]));
for (const route of routeSpecs) {
  const html = routeDocuments.get(route.path);
  if (!html) continue;
  const hrefs = getTags(html, "a").map((tag) => getAttribute(tag, "href")).filter(Boolean);
  const requiredPaths =
    route.path === "/nido"
      ? ["/"]
      : ["/servicios", "/revista", "/evidencias", "/contrato", "/recursos", "/nido"];
  for (const requiredPath of requiredPaths) {
    check(hrefs.some((href) => href === requiredPath || href.startsWith(`${requiredPath}#`)), `${route.output} debe enlazar a ${requiredPath}.`);
  }

  for (const href of hrefs) {
    check(!/^javascript:/i.test(href), `${route.output} contiene un enlace javascript: inseguro.`);
    if (/^(?:mailto:|tel:|https?:\/\/|#)/i.test(href)) continue;
    let destination;
    try {
      destination = new URL(href, `${siteOrigin}${route.path}`);
    } catch {
      check(false, `${route.output} contiene un href inválido: ${href}.`);
      continue;
    }
    if (destination.origin !== siteOrigin) continue;
    const destinationPath = destination.pathname.replace(/\/$/, "") || "/";
    if (routeByPath.has(destinationPath)) continue;
    const publicTarget = `dist${destination.pathname}`;
    check(await exists(publicTarget), `${route.output} enlaza a un destino interno inexistente: ${destination.pathname}.`);
  }
}

// Los servicios pensados para una universidad («… – UCV», «… – UPN») muestran
// su logo: llevan el campo `university` y el archivo existe.
const servicesWithLogo = [...appSource.matchAll(/^\s+university: "([a-z]+)",\n\s+title: "([^"]*)",$/gm)].map(
  (match) => ({ university: match[1], title: match[2] }),
);
const serviceUniversityIds = servicesWithLogo.map((service) => service.university);
// Un `university` escrito de otra forma no se reconocería arriba y, con un id
// que no existe, la tarjeta rompería Inicio y /servicios al dibujarse.
check(
  (appSource.match(/^\s+university\s*:/gm) || []).length === servicesWithLogo.length,
  "Cada `university` de src/App.jsx debe ir justo antes de `title`, entre comillas dobles y con el id en minúsculas de student-universities.js.",
);
const universityTitleCount = (appSource.match(/title: "[^"]* – (?:UCV|UPN)"/g) || []).length;
check(
  universityTitleCount > 0 &&
    servicesWithLogo.filter((service) => / – (?:UCV|UPN)$/.test(service.title)).length === universityTitleCount,
  "Cada servicio que nombra una universidad en el título («… – UCV», «… – UPN») debe declarar `university` para mostrar su logo.",
);
check(
  servicesWithLogo.every(
    (service) => !/ – (?:UCV|UPN)$/.test(service.title) || service.title.toLowerCase().endsWith(` – ${service.university}`),
  ),
  "El logo de un servicio debe ser el de la universidad que nombra su título.",
);
for (const universityId of new Set(serviceUniversityIds)) {
  check(
    await exists(`public/assets/universities/${universityId}.webp`),
    `Falta el logo public/assets/universities/${universityId}.webp de un servicio.`,
  );
}

// La app debe usar el arreglo de 15 elementos tanto en la cuadrícula como en el contador.
check(/gradeResults\.map\(\(result,\s*index\)\s*=>/.test(appSource), "La cuadrícula debe renderizar el arreglo gradeResults.");
check(/casesCount=\{publishedEvidenceGroups\.length\}/.test(appSource), "El contador de Inicio debe reflejar los casos publicados en Evidencias.");
check(/aria-setsize=\{GRADE_GALLERY_SIZE\}/.test(appSource), "La galería debe comunicar sus 15 elementos a tecnologías de asistencia.");

// Presupuestos del artefacto final.
//
// "Inicial" = lo que dist/index.html carga de forma ansiosa (<script src>,
// <link rel=modulepreload>, <link rel=stylesheet>). Cualquier otro archivo en
// build-assets/ solo se alcanza por import() dinámico (rutas de Nido, cada
// videojuego en su propio chunk) y por lo tanto es diferido. Derivarlo del
// HTML real evita depender de un patrón de nombre que se desactualiza cada
// vez que Vite separa un chunk nuevo (p. ej. al añadir un videojuego).
const builtIndexHtml = await read("dist/index.html");
const eagerAssetHrefs = new Set(
  [...builtIndexHtml.matchAll(/<(?:script|link)[^>]*(?:src|href)="([^"]+)"/g)].map((match) => match[1]),
);
const buildAssets = distFiles.filter((file) => /dist\/build-assets\/.*\.(?:js|css|map)$/.test(file));
let javascriptBytes = 0;
let stylesheetBytes = 0;
let initialJavascriptBytes = 0;
let initialStylesheetBytes = 0;
let deployBytesWithoutAudioAndPdf = 0;
let cuentosManifestBytes = 0;
let classicTextBytes = 0;
let classicCoverBytes = 0;
let generatedCoverBytes = 0;
const generatedCoverPaths = new Set(CLASSIC_COLLECTION
  .filter(book => ['ChatGPT Imágenes (web)', 'Generación de imágenes integrada de ChatGPT'].includes(book.cover.generation?.tool))
  .map(book => `dist${book.cover.image}`));
const isClassicText = file => /dist\/build-assets\/nido-classics-[1-5]-[^/]+\.js$/.test(file);
const classicCovers = distFiles.filter(file => /^dist\/assets\/nido\/cuentos\/collection\/[^/]+\.avif$/.test(file));
for (const distFile of distFiles) {
  const bytes = await fileSize(distFile);
  if (isClassicText(distFile)) classicTextBytes += bytes;
  if (classicCovers.includes(distFile)) {
    classicCoverBytes += bytes;
    check(bytes <= 160 * 1024, `${distFile} supera 160 KiB para una portada diferida.`);
  }
  if (generatedCoverPaths.has(distFile)) {
    generatedCoverBytes += bytes;
    check(bytes <= 250 * 1024, `${distFile} supera 250 KiB para una portada editorial generada.`);
  }
  // El directorio se controla por separado con un presupuesto comprimido,
  // que representa mejor su transferencia real que el JSON minificado en disco.
  // El manifiesto de cuentos es el catálogo de locuciones (tiempos por
  // palabra). Viaja con los mp3, no con el motor de /nido.
  if (distFile === "dist/assets/nido/audio/cuentos-manifest.json") {
    cuentosManifestBytes = bytes;
    continue;
  }
  if (!/\.(?:mp3|pdf|docx)$/i.test(distFile)) {
    deployBytesWithoutAudioAndPdf += bytes;
  }
}
for (const buildAsset of buildAssets) {
  const bytes = await fileSize(buildAsset);
  const isEagerAsset = eagerAssetHrefs.has(`/${buildAsset.replace(/^dist\//, "")}`);
  if (buildAsset.endsWith(".js")) {
    javascriptBytes += bytes;
    if (isEagerAsset) initialJavascriptBytes += bytes;
    if (isClassicText(buildAsset)) check(!isEagerAsset, 'Los textos de la biblioteca no deben entrar en la carga inicial del sitio.');
    // 2026-09-10: /nido pasa a un escenario WebGL (Three.js). El motor va en
    // su propio chunk diferido `vendor-three`, que solo se descarga al entrar
    // a /nido; el resto de chunks conserva su tope de 250 KiB.
    // 2026-09-10 (bis): el chunk diferido `CuentosApp` (solo /nido) admite
    // 300 KiB: con diez cuentos lleva el texto de 100 páginas, el arte SVG de
    // 24 personajes y la geometría de 45 figuras 3D; mide 256 KiB tras
    // «Caperucita Roja» y las figuras del reparto del PR #9.
    // 2026-09-11: 320 KiB. Las figuras del reparto pasan a estar articuladas
    // (cabeza, ojos, brazos, alas, cola, patas) con ojos de cuento, y el
    // escenario suma 21 acciones sincronizadas con la narración; el chunk
    // queda en ~300 KiB y se le deja margen sin tocar el presupuesto inicial.
    // 2026-09-11 (bis): 340 KiB. Los fondos pictóricos por página (backdrop.js)
    // y el seguimiento de lectura sobre la página 3D viven en este chunk.
    const chunkLimit = /vendor-three-/.test(buildAsset) ? 760 * 1024 : /CuentosApp-/.test(buildAsset) ? 340 * 1024 : 250 * 1024;
    check(
      bytes <= chunkLimit,
      `${buildAsset} supera el máximo de ${Math.round(chunkLimit / 1024)} KiB por chunk.`,
    );
  }
  if (buildAsset.endsWith(".css")) {
    stylesheetBytes += bytes;
    if (isEagerAsset) initialStylesheetBytes += bytes;
    // 2026-07-25: la hoja crítica conserva su tope de 85 KiB; las diferidas
    // (hoy solo las de /nido) admiten 90 KiB desde la capa de vida de los
    // cinco runtimes interactivos. Ver la nota del CSS total más abajo.
    // 2026-07-26: 90 → 91 KiB por la profundidad de los 540 juegos —
    // perspectiva en la escena y en las cinco mecánicas, capas a distinta Z,
    // sombra proyectada de los dibujos y giro del acierto—: 1,2 KiB reales.
    // 2026-07-27: 91 → 96 KiB por la dinámica adictiva compartida.
    // 2026-07-28: 96 → 100 KiB por el pase P0/P1 (bob seguro sin romper
    // position-scenes, feedback de orden, path y catch pop).
    // Todo sigue diferido en /nido; el CSS inicial conserva 85 KiB.
    const sheetLimit = isEagerAsset ? 85 : 100;
    check(
      bytes <= sheetLimit * 1024,
      `${buildAsset} supera el máximo de ${sheetLimit} KiB por hoja.`,
    );
  }
  check(!buildAsset.endsWith(".map"), `No se deben publicar source maps: ${buildAsset}`);
}
check(
  initialJavascriptBytes > 0 && initialJavascriptBytes <= 450 * 1024,
  `El JavaScript inicial debe estar entre 1 y 450 KiB (${Math.ceil(initialJavascriptBytes / 1024)} KiB).`,
);
// 2026-07: el presupuesto subió a 640 KiB al incorporar la biblioteca
// ilustrada de Nido (stickers SVG, portadas, mascota y escenas) sobre la
// narración profesional. El chunk de Nido es diferido: el JavaScript inicial
// conserva su límite de 450 KiB.
// 2026-07 (bis): 640 → 700 KiB al pasar el catálogo de Nido de 29 a 529 juegos
// (matriz de mecánicas × packs temáticos). Son ~41 KiB minificados para 500
// juegos nuevos —unos 80 bytes por juego— y viven enteros en el chunk diferido
// de /nido, que sigue por debajo de su tope de 250 KiB por chunk.
// 2026-07 (ter): 700 → 740 KiB por el pase de acabado de los stickers (brillo,
// sombra y detalles con encanto en ~55 ilustraciones SVG), las actividades
// táctiles especializadas, la secuenciación de audio sin cortes, los retratos
// semánticos, las escenas diferenciadas y la celebración hablada con frases
// variadas. La matriz del catálogo vive en un chunk cacheable propio; todo
// permanece en rutas diferidas de /nido y se conservan intactos los límites
// inicial de 450 KiB y de 250 KiB por chunk.
// 2026-07-25 (quater): 740 → 755 KiB por el rediseño del escenario de Misión
// del Bosque: parallax de cinco capas cacheadas en lienzos fuera de pantalla,
// luz de contorno y sombras de contacto, partículas y glifos SVG propios en el
// HUD. Son 13 KiB medidos (BosqueGame pasa de 27 a 40 KiB) en un chunk que solo
// se descarga al abrir ese juego, muy por debajo de su tope de 250 KiB; el
// JavaScript inicial sigue clavado en 450 KiB.
// 2026-07-26 (quinquies): 755 → 760 KiB por el motor de dificultad del
// currículo: elección de distractores por parecido (color «redmean», cercanía
// numérica e icono), rampa de opciones por edad y ronda, y escalón adaptativo
// según la racha del niño. Son 3 KiB medidos (el chunk de /nido pasa de 226 a
// 228 KiB, con su tope de 250 KiB por chunk intacto) y afectan a los 529
// juegos a la vez; el JavaScript inicial sigue clavado en 450 KiB.
// 2026-07-26 (sexies): 760 → 766 KiB por las locuciones grabadas de Memoria
// Mágica y Atrapa y Cuenta. Sus diez juegos narraban con la voz sintética del
// sistema porque sus runtimes nunca pedían un mp3; ahora resuelven claves contra
// el manifiesto. Son 4.25 KiB medidos (arcade-voice-lines, un chunk propio que
// sólo se descarga al abrir esos juegos) más el cableado en cada runtime; el
// JavaScript inicial sigue clavado en 450 KiB.
// 2026-07-26 (septies): 766 → 767 KiB por el único JavaScript que necesita la
// profundidad de los 540 juegos: un oyente de puntero que escribe dos ángulos
// en la escena.
// 2026-07-28 (octies): 767 → 772 KiB por el pase P0/P1 de jugabilidad:
// ciclo de frutas field/held/basket, catch pop+pointer capture, path delay
// en error y skip de celebración. El JS inicial sigue en 450 KiB.
// 2026-09-10: 792 → 1400 KiB porque /nido pasa de juegos 2D a una biblioteca
// de cuentos en WebGL: Three.js (~600 KiB minificado) va en el chunk diferido
// `vendor-three`, que solo se descarga al entrar a /nido. A cambio salen del
// bundle el motor de juegos y la matriz de 529 juegos (~270 KiB). El
// JavaScript inicial conserva el límite de 450 KiB.
// 2026-08-03: 772 → 792 KiB por el buscador especializado de /recursos:
// carga, filtrado y ranking local de tesis. Su chunk es diferido y el JS
// inicial conserva el límite de 450 KiB.
// 2026-09-15: +40 KiB acotados para los repartos de 35 clásicos, geometría
// articulada y lectura del dispositivo. Todo sigue diferido a /nido; no cambia
// ningún límite inicial ni por chunk. Medición de esta entrega: ~1406 KiB.
// 2026-09-29: 1440 → 1480 KiB (aprobado por el dueño) para Nido Película.
// Medido con `npm run build`: main 1404,4 KiB; con WP2 (figuras horneadas,
// resaltado sin recargas, calidad adaptable) 1421,9 KiB; con WP1 + WP2
// 1437,8 KiB, a 2 KiB del tope. Las entregas WP3–WP7 suman código y WP5 retira
// el postprocesado Bokeh (~17 KiB). Todo sigue diferido a /nido: no cambia el
// JS inicial (450 KiB) ni el tope por chunk (250 KiB; CuentosApp baja a 246 KiB).
// 2026-11-13: 1480 → 1484 KiB por los datos de Tesis20 en el contrato y el pie,
// pedidos por el dueño: partes con RUC y representante, firmas, oficinas e
// índice de cláusulas (+3,8 KiB en el chunk diferido de /contrato) y la banda
// de oficinas con RUC del pie (+1,6 KiB). Medido: 1482,2 KiB. Ya compensado lo
// posible: íconos que ya viajaban en el bundle y el JSON-LD de la organización
// solo en el HTML prerenderizado. El JS inicial queda en 405 KiB (tope 450).
// 2026-11-14: 1484 → 1510 KiB por la Revista Científica Tesis20 (/revista),
// pedida por el dueño: chunk diferido journal-page (+20,6 KB, casi todo el
// texto de normas, proceso y políticas) y +1,2 KiB en el bundle principal
// (menú, metadatos y mensaje de WhatsApp). Medido: 1505,8 KiB. El JS inicial
// queda en 407 KiB (tope 450) y el CSS inicial no cambia.
check(
  javascriptBytes - classicTextBytes <= 1510 * 1024,
  `El JavaScript de aplicación sin los textos de la colección no debe superar 1510 KiB (${Math.ceil((javascriptBytes - classicTextBytes) / 1024)} KiB).`,
);
// 2026-09-12: 35 textos autorizados y 33 ilustraciones históricas. Se acotan
// aparte los datos editoriales, sin aumentar el presupuesto del motor ni de
// la carga inicial. Las portadas se solicitan según proximidad en la estantería.
check(classicTextBytes > 0 && classicTextBytes <= 350 * 1024, 'Los 35 textos de la colección superan 350 KiB o faltan en el build.');
check(classicCovers.length === 33, 'La colección necesita exactamente 33 portadas nuevas y reutiliza dos portadas existentes.');
check(classicCoverBytes <= 2.5 * 1024 * 1024, 'Las 33 portadas de la colección superan 2.5 MiB.');
// Arte solicitado el 16-09-2026: carga diferida por proximidad, presupuesto
// separado y verificado contra el catálogo. No amplía el límite del motor.
check(generatedCoverPaths.size <= 33, 'La renovación editorial supera las 33 portadas de clásicos.');
for (const coverPath of generatedCoverPaths) {
  check(/^dist\/assets\/nido\/cuentos\/covers\/[a-z0-9-]+-(?:chatgpt-v2|imagegen-v3)\.avif$/.test(coverPath), `Ruta editorial inesperada: ${coverPath}`);
  check(distFiles.includes(coverPath), `Falta la portada editorial ${coverPath}.`);
}
check(generatedCoverBytes <= generatedCoverPaths.size * 250 * 1024, 'Las nuevas portadas exceden su presupuesto de 250 KiB por título.');
check(
  initialStylesheetBytes > 0 && initialStylesheetBytes <= 85 * 1024,
  `El CSS inicial debe estar entre 1 y 85 KiB (${Math.ceil(initialStylesheetBytes / 1024)} KiB).`,
);
// 2026-07-25: 160 → 180 KiB para las escenas diferenciadas de las 40 tarjetas,
// las celebraciones y los layouts verticales de Catch/Bosque. Todo permanece
// diferido en /nido; el CSS inicial y cada hoja conservan su límite de 85 KiB.
// 2026-07-25 (bis): 180 → 184 KiB por la hoja nueva de Misión del Bosque (HUD
// de vidrio, bocadillo de Luma y mandos táctiles de ≥64 px): 2 KiB reales,
// también diferidos en /nido.
// 2026-07-25 (ter): 184 → 190 KiB por la capa de vida de los cinco runtimes
// interactivos que comparten los 540 juegos.
// 2026-07-27: 190 → 196 KiB por la dinámica adictiva de los 540.
// 2026-07-28: 196 → 202 KiB por feedback de orden/path y catch pop seguro.
// 2026-08-03: 202 → 212 KiB para el buscador diferido de tesis en /recursos;
// el CSS inicial conserva su límite de 85 KiB.
check(
  stylesheetBytes <= 212 * 1024,
  `El CSS total con rutas diferidas no debe superar 212 KiB (${Math.ceil(stylesheetBytes / 1024)} KiB).`,
);

// Toda animación CSS necesita su @keyframes. Si falta, no hay error: el
// elemento simplemente no se mueve (así quedó quieta la cinta de universidades
// el 2026-10-22). Se revisa todo el CSS construido y los <style> en línea.
{
  const ANIMATION_KEYWORDS = new Set([
    "none", "initial", "inherit", "unset", "revert", "revert-layer",
    "linear", "ease", "ease-in", "ease-out", "ease-in-out", "step-start", "step-end",
    "infinite", "normal", "reverse", "alternate", "alternate-reverse",
    "forwards", "backwards", "both", "running", "paused",
  ]);
  const splitTopLevel = (value, separator) => {
    const parts = [];
    let depth = 0;
    let current = "";
    for (const char of value) {
      if (char === "(") depth += 1;
      if (char === ")") depth -= 1;
      if (depth === 0 && (separator === " " ? /\s/.test(char) : char === separator)) {
        if (current.trim()) parts.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
  };
  const cssSources = [];
  for (const asset of buildAssets.filter((file) => file.endsWith(".css"))) {
    cssSources.push(await read(asset));
  }
  for (const htmlFile of distFiles.filter((file) => file.endsWith(".html"))) {
    const html = await read(htmlFile);
    for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) cssSources.push(match[1]);
  }
  const allCss = cssSources.join("\n");
  const definedKeyframes = new Set(
    [...allCss.matchAll(/@(?:-webkit-)?keyframes\s+([-\w]+)/g)].map((match) => match[1]),
  );
  const missingKeyframes = new Set();
  for (const match of allCss.matchAll(/(?:^|[;{\s])(?:-webkit-)?animation(-name)?\s*:\s*([^;}]+)/g)) {
    const isNameOnly = Boolean(match[1]);
    for (const layer of splitTopLevel(match[2].replace(/!important/g, ""), ",")) {
      const tokens = splitTopLevel(layer, " ");
      const name = isNameOnly
        ? tokens[0]
        : tokens.find((token) => /^-?[a-zA-Z_][-\w]*$/.test(token) && !ANIMATION_KEYWORDS.has(token));
      if (name && !ANIMATION_KEYWORDS.has(name) && !name.startsWith("var(") && !definedKeyframes.has(name)) {
        missingKeyframes.add(name);
      }
    }
  }
  check(
    missingKeyframes.size === 0,
    `Animaciones CSS sin @keyframes (no se moverían): ${[...missingKeyframes].join(", ")}.`,
  );
}
// 2026-08-02: 9 → 9.5 MiB para 64 fotografías sintéticas empaquetadas en
// cuatro hojas AVIF locales (267 KiB medidos). Solo /docentes las referencia;
// no se incorporaron 4,000 binarios ni dependencias externas.
// 2026-09-01: 9.5 → 9.51 MiB por el ItemList estático de repositorios en
// /recursos (el .docx del contrato no entra: se excluye junto a PDF y MP3).
// 2026-09-10: 9.51 → 10.1 MiB por el escenario WebGL de /nido: Three.js va en
// el chunk diferido `vendor-three` (~560 KiB) que solo se descarga en /nido;
// el motor de juegos anterior ya no se compila. Sin binarios nuevos.
// 2026-09-10 (bis): 10.1 → 10.2 MiB por «Los tres cerditos» en /nido: cuatro
// personajes y cuatro escenografías SVG, cinco figuras 3D, su portada AVIF
// (13 KiB) y las entradas del manifiesto de voz. Los mp3 siguen excluidos.
// 2026-09-10 (ter): 10.2 → 10.3 MiB por «Caperucita Roja»: cuatro personajes,
// dos escenografías, cinco figuras 3D, su portada AVIF (64 KiB) y el manifiesto.
// 2026-09-10 (quater): 10.3 → 10.5 MiB por la portada ilustrada de «Los tres
// cerditos» (136 KiB), el manifiesto de música/efectos y las acciones del
// escenario. Música y efectos son mp3 y siguen fuera del presupuesto.
// Portada exacta aportada por el usuario: presupuesto independiente y acotado,
// igual que los textos y las ilustraciones históricas de la colección.
const pulgarcitoCoverBytes = await fileSize('dist/assets/nido/cuentos/covers/pulgarcito-v1.avif');
check(pulgarcitoCoverBytes <= 70 * 1024, 'La portada aprobada de Pulgarcito supera 70 KiB.');
const baseDeployBytes = deployBytesWithoutAudioAndPdf - classicTextBytes - classicCoverBytes - generatedCoverBytes - pulgarcitoCoverBytes;
// +50 KiB para la dirección y geometría de clásicos; sin audios nuevos.
// +0.2 MiB para la evidencia del caso 099 (captura 164 KiB + miniatura 50 KiB).
// +0.3 MiB para la evidencia del caso 468 (captura 205 KiB + miniatura 59 KiB).
check(baseDeployBytes <= 11.05 * 1024 * 1024, `El build sin audios/PDF ni la colección editorial acotada supera 11.05 MiB (${(baseDeployBytes / 1024 / 1024).toFixed(2)} MiB).`);
check(cuentosManifestBytes > 0 && cuentosManifestBytes <= 400 * 1024, `El manifiesto de voz de los cuentos supera 400 KiB o falta (${Math.ceil(cuentosManifestBytes / 1024)} KiB).`);

for (const htmlFile of distFiles.filter((file) => file.endsWith(".html"))) {
  check((await fileSize(htmlFile)) <= 300 * 1024, `${htmlFile} supera 300 KiB.`);
}
for (const thumbnail of distFiles.filter((file) => file.includes("/assets/thumbnails/") && /\.(?:png|jpe?g|webp)$/i.test(file))) {
  check((await fileSize(thumbnail)) <= 250 * 1024, `${thumbnail} supera 250 KiB.`);
}
for (const audio of distFiles.filter((file) =>
  /\/assets\/(?:nido\/)?audio\/.*\.mp3$/i.test(file),
)) {
  check((await fileSize(audio)) <= 1_200 * 1024, `${audio} supera 1.2 MiB.`);
}
for (const imageFile of distFiles.filter((file) => /\.(?:avif|png|jpe?g|webp|svg)$/i.test(file))) {
  const bytes = await readFile(path.join(root, imageFile));
  check(isValidImageSignature(path.extname(imageFile).toLowerCase(), bytes), `${imageFile} no coincide con su extensión declarada.`);
  check(bytes.length <= 1_800 * 1024, `${imageFile} supera el máximo de 1.8 MiB.`);
}

let trackedPublicQa = "";
try {
  trackedPublicQa = execFileSync("git", ["ls-files", "public"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((file) => /(^|\/)qa(?:-|\/)/.test(file))
    .join(", ");
} catch {
  // El control del índice de Git es opcional fuera de un checkout.
}
check(!trackedPublicQa, `Hay archivos QA versionados dentro de public/: ${trackedPublicQa}`);

if (failures.length) {
  console.error(`\nFallaron ${failures.length} de ${checks} controles de calidad:\n`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`✓ ${checks} controles de HTML por ruta, SEO, enlaces, evidencias, PWA, CSP y presupuesto completados.`);
}
