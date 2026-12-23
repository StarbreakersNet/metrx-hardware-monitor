/**
 * Au changement de canal (2.1.0-beta.4 → 2.1.0), réunit dans la section [Unreleased] du CHANGELOG
 * les notes des préversions précédentes : la nouvelle version contient tous leurs changements, et
 * les utilisateurs de son canal ne les ont pas encore reçus. Sans effet dans les autres cas.
 *
 * Les alphas ne sont pas relues pour une stable qui suit une beta : elles sont déjà dans la beta.1.
 *
 * Usage : node .github/scripts/collect-prerelease-notes.js <dernière version> <prochaine version>
 */
import { readFileSync, writeFileSync } from "node:fs";

const CHANGELOG = "CHANGELOG.md";
const CATEGORIES = ["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security"];

const [latest, next] = process.argv.slice(2);
const parse = version => version.match(/^([\d.]+)(?:-([a-z]+))?/).slice(1);
const [target, stage] = parse(latest);
const [nextTarget, nextStage] = parse(next);

if (!stage || target !== nextTarget || stage === nextStage) {
  process.exit(0);
}

const [header, ...sections] = readFileSync(CHANGELOG, "utf8").split(/^(?=## \[)/m);
const unreleased = sections.findIndex(section => section.startsWith("## [Unreleased]"));
const prereleases = sections.filter(section => section.startsWith(`## [${target}-${stage}`));
const notes = new Map(CATEGORIES.map(category => [category, []]));

// De la plus ancienne à la plus récente, puis les changements pas encore publiés
for (const section of [...prereleases.reverse(), sections[unreleased]]) {
  for (const block of section.split(/^### /m).slice(1)) {
    const [category, ...lines] = block.split("\n");
    const name = category.trim();

    notes.set(name, [...(notes.get(name) ?? []), lines.join("\n").trim()]);
  }
}

const body = [...notes]
  .filter(([, entries]) => entries.length > 0)
  .map(([category, entries]) => `### ${category}\n\n${entries.join("\n")}\n\n`)
  .join("");

sections[unreleased] = `## [Unreleased]\n\n${body}`;
writeFileSync(CHANGELOG, header + sections.join(""));
console.log(`Notes réunies depuis ${prereleases.length} préversion(s) ${target}-${stage}`);
