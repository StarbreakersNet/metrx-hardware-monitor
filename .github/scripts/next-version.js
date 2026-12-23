/**
 * Calcule le numéro de la prochaine version à partir des tags de la branche courante
 * (utilisé par prepare-release.yml).
 *
 * Seuls les tags fusionnés dans la branche comptent : sur hotfix/2.1.1, créée depuis le tag 2.1.0,
 * une 2.2.0-beta.1 publiée depuis main est ignorée.
 *
 * Après une stable, la portée donne la version suivante. Après une alpha ou une beta, elle est
 * ignorée : le numéro visé est déjà connu.
 *
 * Usage : RELEASE_CHANNEL=beta RELEASE_SCOPE=nouveauté node .github/scripts/next-version.js
 * RELEASE_NUMBER, s'il est rempli, remplace le calcul.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta)(?:\.(0|[1-9]\d*))?)?$/;
const STAGES = ["alpha", "beta", undefined];

function parse(tag) {
  const match = VERSION.exec(tag);

  if (!match) {
    return null;
  }

  const [, major, minor, patch, stage, iteration] = match;

  return {
    tag,
    numbers: [major, minor, patch].map(Number),
    stage,
    iteration: Number(iteration ?? 0),
  };
}

function compare(a, b) {
  const rank = version => [...version.numbers, STAGES.indexOf(version.stage), version.iteration];
  const [left, right] = [rank(a), rank(b)];
  const index = left.findIndex((value, position) => value !== right[position]);

  return index === -1 ? 0 : left[index] - right[index];
}

function fail(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}

function startNextVersion(scope, [major, minor, patch]) {
  switch (scope) {
    case "correctif":
      return `${major}.${minor}.${patch + 1}`;
    case "nouveauté":
      return `${major}.${minor + 1}.0`;
    case "majeure":
      return `${major + 1}.0.0`;
    default:
      return fail(`Portée inconnue : « ${scope} ».`);
  }
}

function computeNext(channel, scope, { tag, numbers, stage, iteration }) {
  if (!["alpha", "beta", "stable"].includes(channel)) {
    fail(`Canal inconnu : « ${channel} ».`);
  }

  if (channel === "alpha" && stage === "beta") {
    fail(
      `La dernière version, ${tag}, est déjà en beta : une alpha de ${numbers.join(".")} serait considérée comme plus ancienne. Choisir « beta » ou « stable », ou saisir un numéro.`
    );
  }

  const target = stage ? numbers.join(".") : startNextVersion(scope, numbers);

  if (channel === "stable") {
    return target;
  }

  return `${target}-${channel}.${stage === channel ? iteration + 1 : 1}`;
}

const listTags = (...args) =>
  execFileSync("git", ["tag", "--list", ...args], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);

const latest = listTags("--merged", "HEAD").map(parse).filter(Boolean).sort(compare).at(-1);

if (!latest) {
  fail("Aucun tag de version sur cette branche.");
}

const channel = process.env.RELEASE_CHANNEL;
// Les choix du formulaire contiennent un exemple après la portée : « correctif (2.1.0 → 2.1.1) »
const scope = (process.env.RELEASE_SCOPE ?? "").split(" ")[0];
const number = (process.env.RELEASE_NUMBER ?? "").trim();
const next = number || computeNext(channel, scope, latest);
const parsed = parse(next);

if (!parsed) {
  fail(`« ${next} » n'est pas un numéro valide. Exemples : 3.0.0, 3.0.0-beta.1, 3.0.0-alpha.1.`);
}

if (compare(parsed, latest) <= 0) {
  fail(`${next} n'est pas supérieur à la dernière version de cette branche, ${latest.tag}.`);
}

if (listTags().includes(next)) {
  fail(`Le tag ${next} existe déjà sur une autre branche.`);
}

console.log(`${latest.tag} → ${next}`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `latest=${latest.tag}\nversion=${next}\n`);
}
