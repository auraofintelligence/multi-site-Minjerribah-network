import { access, readFile, readdir } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("../", import.meta.url);
const rootPath = decodeURIComponent(root.pathname.replace(/^\/(?:([A-Za-z]:))/, "$1"));
const entries = await readdir(rootPath, { withFileTypes: true });
const htmlFiles = entries
  .filter((entry) => entry.isFile() && extname(entry.name) === ".html")
  .map((entry) => entry.name)
  .sort();

const publicPages = [
  "index.html",
  "seven-mile.html",
  "places.html",
  "ballow-road.html",
  "mens-recovery.html",
  "women-children.html",
  "housing.html",
  "ageing-longevity.html",
  "claytons-road.html",
  "structure.html",
  "connections.html",
  "sources.html",
  "sitemap.html",
];

const mainNavigation = [
  ["index.html", "Home"],
  ["seven-mile.html", "7 Mile"],
  ["places.html", "Places"],
  ["ballow-road.html", "9 Ballow Road"],
  ["mens-recovery.html", "Men's recovery"],
  ["women-children.html", "Women and children"],
  ["housing.html", "Housing"],
  ["ageing-longevity.html", "Aged care and longevity"],
  ["claytons-road.html", "82 Claytons Road"],
  ["structure.html", "Vehicles and money"],
  ["connections.html", "Connections"],
  ["sources.html", "Sources and status"],
  ["sitemap.html", "Site map"],
];

const errors = [];

for (const page of publicPages) {
  if (!htmlFiles.includes(page)) errors.push(`Missing page: ${page}`);
}

for (const file of htmlFiles) {
  const source = await readFile(join(rootPath, file), "utf8");
  const navMatch = source.match(/<nav class="site-nav"[\s\S]*?<\/nav>/);

  if (!navMatch) {
    errors.push(`${file}: missing main navigation`);
  } else {
    let previousIndex = -1;
    for (const [page, label] of mainNavigation) {
      const needle = `href="${page}"`;
      const index = navMatch[0].indexOf(needle);
      if (index < 0) errors.push(`${file}: navigation is missing ${label}`);
      if (index >= 0 && navMatch[0].indexOf(needle, index + needle.length) >= 0) errors.push(`${file}: navigation repeats ${label}`);
      if (index >= 0 && index < previousIndex) errors.push(`${file}: ${label} is out of navigation order`);
      if (index >= 0) previousIndex = index;
    }
  }

  const expectedCurrent = publicPages.includes(file) ? file : null;
  const currentLinks = navMatch ? [...navMatch[0].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*aria-current="page"/g)].map((match) => match[1]) : [];
  if (expectedCurrent && (currentLinks.length !== 1 || currentLinks[0] !== expectedCurrent)) {
    errors.push(`${file}: current-page highlight does not match ${expectedCurrent}`);
  }
  if (!expectedCurrent && currentLinks.length) errors.push(`${file}: unexpected current-page highlight`);

  if (!source.includes('class="to-top"')) errors.push(`${file}: missing return-to-top control`);
  if (!source.includes('class="route-nav"')) errors.push(`${file}: missing previous/next navigation`);
  if (!source.includes('rel="icon"')) errors.push(`${file}: missing favicon link`);
  if (!source.includes('rel="apple-touch-icon"')) errors.push(`${file}: missing Apple touch icon link`);
  if (!source.includes('rel="manifest"')) errors.push(`${file}: missing web manifest link`);
  if (!source.includes('href="sitemap.html"')) errors.push(`${file}: missing human-readable site map link`);
  if (/Ready S\.E\.T\.(?! Co-op)/.test(source)) errors.push(`${file}: Ready S.E.T. must include Co-op`);
  if (/Noonucal|Nunukle|Noonuccul/i.test(source)) errors.push(`${file}: incorrect Noonuccal spelling`);
  if (/[\u2013\u2014]/.test(source)) errors.push(`${file}: contains an en dash or em dash`);
  if (/\bcan\b/i.test(source)) errors.push(`${file}: contains the authority-prone word can`);
  if (/status-pill|section-kicker/.test(source)) errors.push(`${file}: contains an eyebrow treatment`);
  if (/7 Mile is the (?:lead|heart)|7 Mile leads|first on-Country|grow around it/i.test(source)) {
    errors.push(`${file}: contains ranking or centre-of-network language`);
  }

  const externalLinks = [...source.matchAll(/<a\b([^>]*href="https?:\/\/[^\"]+"[^>]*)>/g)];
  for (const [, attributes] of externalLinks) {
    if (!/target="_blank"/.test(attributes) || !/rel="noopener noreferrer"/.test(attributes)) {
      errors.push(`${file}: external link missing secure new-tab attributes`);
    }
  }

  const localReferences = [...source.matchAll(/(?:href|src)="([^"#?]+)"/g)]
    .map((match) => match[1])
    .filter((reference) => !/^(?:https?:|mailto:|tel:|data:)/.test(reference));
  for (const reference of localReferences) {
    try {
      await access(join(rootPath, reference));
    } catch {
      errors.push(`${file}: missing local file ${reference}`);
    }
  }
}

const heroSources = new Map();
for (const page of publicPages) {
  const source = await readFile(join(rootPath, page), "utf8");
  const hero = source.match(/<img[^>]+class="hero-image"[^>]+src="([^"]+)"|<img[^>]+src="([^"]+)"[^>]+class="hero-image"/);
  if (!hero) {
    errors.push(`${page}: missing a hero image`);
    continue;
  }
  const heroSource = hero[1] || hero[2];
  if (heroSources.has(heroSource)) errors.push(`${page}: duplicates the hero used by ${heroSources.get(heroSource)}`);
  heroSources.set(heroSource, page);
}

for (const asset of [
  "assets/styles.css",
  "assets/site.js",
  "favicon.ico",
  "apple-touch-icon.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "site.webmanifest",
  "sitemap.xml",
]) {
  try {
    await access(join(rootPath, asset));
  } catch {
    errors.push(`Missing asset: ${asset}`);
  }
}

const manifest = JSON.parse(await readFile(join(rootPath, "site.webmanifest"), "utf8"));
for (const icon of manifest.icons || []) {
  try {
    await access(join(rootPath, icon.src));
  } catch {
    errors.push(`Manifest icon is missing: ${icon.src}`);
  }
}

const css = await readFile(join(rootPath, "assets/styles.css"), "utf8");
if (!/html\s*\{[^}]*font-size:\s*18px/s.test(css)) errors.push("styles.css: desktop base text is not locked to 18px");
if (!/@media[^{}]*max-width:[^{]+\{[\s\S]*?html\s*\{[^}]*font-size:\s*17px/s.test(css)) {
  errors.push("styles.css: mobile base text is not locked to 17px");
}
if (/font-size:\s*\.[0-9]+rem/.test(css)) errors.push("styles.css: contains text smaller than the base size");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Checked ${htmlFiles.length} HTML files and ${publicPages.length} public pages.`);
console.log("Navigation, unique heroes, readable type, favicon, local files, wording and link boundaries passed.");
