// Écrit dans dist/ une page HTML toute prête par langue, depuis la version serveur de dist/server.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";

const DIST = new URL("../dist/", import.meta.url);
const SITE_URL = (process.env.SITE_URL ?? "http://localhost:4173").replace(/\/$/, "");

const { renderPages } = await import(new URL("server/entry-server.js", DIST));
const template = await readFile(new URL("index.html", DIST), "utf8");
const { fontUrls, base, languageScript, pages } = await renderPages();

function escapeHtml(text) {
  return text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function addressOf(page) {
  return `${SITE_URL}/${page.path}`;
}

function headOf(page) {
  const title = escapeHtml(page.meta.title);
  const description = escapeHtml(page.meta.description);
  return [
    ...(page === pages[0] ? [`<script>${languageScript}</script>`] : []),
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${addressOf(page)}" />`,
    ...pages.map(
      other => `<link rel="alternate" hreflang="${other.locale}" href="${addressOf(other)}" />`
    ),
    `<link rel="alternate" hreflang="x-default" href="${addressOf(pages[0])}" />`,
    ...fontUrls.map(
      url => `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin />`
    ),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${addressOf(page)}" />`,
    `<meta property="og:image" content="${SITE_URL}/preview.jpg" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
}

function documentOf(page) {
  return template
    .replace('<html lang="en">', `<html lang="${page.locale}">`)
    .replace("<!--head-->", () => headOf(page))
    .replace("<!--app-->", () => page.html);
}

for (const page of pages) {
  const folder = new URL(page.path, DIST);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("index.html", folder), documentOf(page));
}

const home = `<meta http-equiv="refresh" content="0; url=${base}" />`;
await writeFile(new URL("404.html", DIST), `<!doctype html><title>Metrx</title>${home}\n`);
await rm(new URL("server", DIST), { recursive: true });

process.stdout.write(`${pages.length} pages written in ${fileURLToPath(DIST)}\n`);
