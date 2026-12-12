import { PLACES, placeById } from "../data/places";
import { foldText } from "./format";

/**
 * Extra phrases riders and the model actually use.
 * Full official names are added automatically from the directory.
 */
const EXTRA_ALIASES: Record<string, readonly string[]> = {
  azza: ["AZZA", "AZZA Heritage Home"],
  palace: ["Dutch Palace", "Mattancherry Palace"],
  synagogue: ["Paradesi Synagogue", "synagogue"],
  jewtown: ["Jew Town"],
  nets: ["Chinese fishing nets", "Vasco da Gama Square", "fishing nets"],
  stfrancis: ["St. Francis Church", "St Francis Church"],
  santacruz: ["Santa Cruz Basilica", "Santa Cruz"],
  ipm: ["Indo-Portuguese Museum"],
  kathakali: ["Kathakali Centre", "Kathakali Center", "Kathakali"],
  marine: ["Marine Drive promenade"],
  srikrishna: ["Sri Krishna Cafe", "Sri Krishna Café"],
  keralacafe: ["Kerala Cafe", "Kerala Café"],
  vlb: ["Vijaya Lakshmi Bhavan"],
  kayees: ["Kayees", "Kayees Rahmathulla"],
  nooriya: ["Nooriya"],
  paragon: ["Fort Paragon", "Calicut Paragon"],
  grand: ["Grand Pavilion"],
  nettoor: ["Nettoor Toddy Shop", "Nettoor Toddy"],
  mulla: ["Mullapanthal"],
  kashi: ["Kashi Art Cafe", "Kashi Art Café", "Kashi"],
  pandhal: ["Pandhal"],
  loafers: ["Loafers Corner"],
  mocha: ["Mocha Art Cafe", "Mocha Art Café"],
  rawal: ["Rawal Lassi"],
  fusion: ["Fusion Bay"],
  seagull: ["Seagull"],
  jetty: ["Jetty Restaurant"],
  "wm-mattancherry": ["Mattancherry Water Metro", "Mattancherry terminal"],
  "wm-fortkochi": ["Fort Kochi Water Metro", "Fort Kochi terminal"],
  "wm-highcourt": ["High Court Water Metro", "High Court terminal", "High Court jetty"],
};

interface Alias {
  id: string;
  needle: string;
}

interface Hit {
  index: number;
  length: number;
  id: string;
}

function isLetterOrNumber(char: string): boolean {
  return char !== "" && /[\p{L}\p{N}]/u.test(char);
}

function isBoundary(text: string, start: number, end: number): boolean {
  const before = start > 0 ? text.charAt(start - 1) : "";
  const after = end < text.length ? text.charAt(end) : "";
  return !isLetterOrNumber(before) && !isLetterOrNumber(after);
}

function buildAliases(): Alias[] {
  const seen = new Set<string>();
  const aliases: Alias[] = [];

  const add = (id: string, label: string) => {
    const needle = foldText(label).replace(/\s+/g, " ").trim();
    if (needle.length < 4) return;
    const key = `${id}\n${needle}`;
    if (seen.has(key)) return;
    seen.add(key);
    aliases.push({ id, needle });
  };

  for (const place of PLACES) {
    add(place.id, place.name);
    const withoutParen = place.name.replace(/\s*\([^)]*\)\s*/g, " ").trim();
    add(place.id, withoutParen);
    for (const part of withoutParen.split(/\s*(?:,| by )\s*/)) add(place.id, part);
    for (const extra of EXTRA_ALIASES[place.id] ?? []) add(place.id, extra);
  }

  return aliases;
}

const ALIASES = buildAliases();

for (const id of Object.keys(EXTRA_ALIASES)) {
  if (!placeById(id)) throw new Error(`Unknown place alias: ${id}`);
}

function foldedIndex(original: string, index: number): number {
  return foldText(original.slice(0, index)).length;
}

/**
 * Pull known stops out of a model reply and remove [[id]] markers
 * so the rider never sees raw tags.
 */
export function extractPlaceMentions(reply: string): { text: string; ids: string[] } {
  const folded = foldText(reply);
  const hits: Hit[] = [];

  for (const match of reply.matchAll(/\[\[\s*([a-z0-9-]+)\s*\]\]/gi)) {
    const id = match[1]?.toLowerCase();
    if (!id || !placeById(id)) continue;
    const index = foldedIndex(reply, match.index ?? 0);
    hits.push({ index, length: foldText(match[0]).length, id });
  }

  for (const alias of ALIASES) {
    let from = 0;
    while (from < folded.length) {
      const at = folded.indexOf(alias.needle, from);
      if (at < 0) break;
      const end = at + alias.needle.length;
      if (isBoundary(folded, at, end)) {
        hits.push({ index: at, length: alias.needle.length, id: alias.id });
      }
      from = end;
    }
  }

  const claimed: { start: number; end: number }[] = [];
  const accepted: Hit[] = [];
  const byLength = hits.slice().sort((a, b) => b.length - a.length || a.index - b.index);
  for (const hit of byLength) {
    const end = hit.index + hit.length;
    const overlaps = claimed.some((span) => hit.index < span.end && end > span.start);
    if (overlaps) continue;
    claimed.push({ start: hit.index, end });
    accepted.push(hit);
  }
  accepted.sort((a, b) => a.index - b.index);

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const hit of accepted) {
    if (seen.has(hit.id)) continue;
    seen.add(hit.id);
    ids.push(hit.id);
  }

  const text = reply
    .replace(/\[\[\s*[a-z0-9-]*\s*\]\]/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();

  return { text, ids };
}
