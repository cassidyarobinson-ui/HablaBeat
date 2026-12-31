// Color words look like the color they name: "verde" is green, and so is "uva verde".
export type Paint = { bg: string; ink: string; /** An outline, for colors close to the background. */ line?: string }
const WHITE = "#ffffff", DARK = "#1f1400"
const COLORS: [RegExp, Paint][] = [
  [/^roj[oa]s?$/, { bg: "#DC2626", ink: WHITE }],
  [/^naranjas?$/, { bg: "#FB8C1A", ink: DARK }],
  [/^amarill[oa]s?$/, { bg: "#FFD91A", ink: DARK }],
  [/^verdes?$/, { bg: "#15803D", ink: WHITE }],
  [/^azul(es)?$/, { bg: "#1D4ED8", ink: WHITE }],
  [/^morad[oa]s?$/, { bg: "#7E22CE", ink: WHITE }],
  [/^blanc[oa]s?$/, { bg: "#FFFFFF", ink: "#111827" }],
  [/^negr[oa]s?$/, { bg: "#08080C", ink: WHITE, line: "rgba(255,255,255,.55)" }],
  [/^gris(es)?$/, { bg: "#6B7280", ink: WHITE }],
]
export function paintOf(es: string): Paint | undefined {
  for (const part of es.toLowerCase().split(" ")) for (const [word, paint] of COLORS) if (word.test(part)) return paint
}
/** One color for each group of words. */
const GROUPS = ["#BE123C", "#1D4ED8", "#15803D", "#7E22CE", "#B45309", "#0E7490", "#BE185D", "#4D6B0A"]
const NAMED: [RegExp, string][] = [[/^red\b/i, "#DC2626"], [/^orange\b/i, "#C2410C"], [/^yellow\b/i, "#A16207"], [/^green\b/i, "#15803D"], [/^purple\b/i, "#7E22CE"]]
/** Groups named after a color, like the green fruits, get that color. */
export const groupColor = (title: string, i: number): string => NAMED.find(([name]) => name.test(title))?.[1] ?? GROUPS[i % GROUPS.length]
