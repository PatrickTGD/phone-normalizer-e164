// Fast phone normalizer: one pass per line, table lookup by calling
// code. Each entry is [trunkZeroDropped, allowedNationalLengths].
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "fs";

const TABLE: Record<string, [boolean, number[]]> = {
  "1": [false, [10]], "20": [true, [8, 9, 10]], "27": [true, [9]],
  "30": [false, [10]], "31": [true, [9]], "32": [true, [8, 9]],
  "33": [true, [9]], "34": [false, [9]], "39": [false, [6, 7, 8, 9, 10, 11]],
  "40": [true, [9]], "41": [true, [9]], "44": [true, [9, 10]],
  "45": [false, [8]], "46": [true, [7, 8, 9]], "47": [false, [8]],
  "48": [false, [9]], "49": [true, [6, 7, 8, 9, 10, 11]],
  "51": [true, [8, 9]], "52": [false, [10]], "55": [true, [10, 11]],
  "56": [false, [9]], "60": [true, [8, 9, 10]], "61": [true, [9]],
  "64": [true, [8, 9, 10]], "65": [false, [8]], "66": [true, [8, 9]],
  "81": [true, [9, 10]], "82": [true, [8, 9, 10]], "84": [true, [9, 10]],
  "86": [true, [10, 11]], "90": [true, [10]], "91": [true, [10]],
  "92": [true, [9, 10]], "94": [true, [9]], "212": [true, [9]],
  "234": [true, [8, 10]], "254": [true, [9]], "351": [false, [9]],
  "353": [true, [7, 8, 9]], "380": [true, [9]], "420": [false, [9]],
  "852": [false, [8]], "886": [true, [8, 9]], "966": [true, [9]],
  "971": [true, [8, 9]], "972": [true, [8, 9]],
};
const EXTENSION = /^(?:extension|ext\.?|x|#)[ \t]*\d{1,6}[ \t]*$/i;

function normalize(line: string): string {
  // Step 1: an extension tail, if a letter or # appears at all.
  let end = line.length;
  for (let i = 0; i < line.length; i++) {
    const c = line.charCodeAt(i);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      if (!EXTENSION.test(line.slice(i))) return "INVALID";
      end = i;
      break;
    }
  }
  // Step 2: collect digits, validate plus sign and noise characters.
  let digits = "";
  let plus = false;
  for (let i = 0; i < end; i++) {
    const c = line.charCodeAt(i);
    if (c >= 48 && c <= 57) digits += line[i];
    else if (c === 43) {
      if (plus || digits.length > 0) return "INVALID";
      plus = true;
    } else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47
               || c === 40 || c === 41) {
      // noise: space, tab, hyphen, dot, slash, brackets
    } else return "INVALID";
  }
  if (!digits) return "INVALID";
  // Step 3: international prefix, first fitting case wins.
  let rest: string;
  if (plus) rest = digits;
  else if (digits.startsWith("00")) rest = digits.slice(2);
  else if (digits.startsWith("011")) rest = digits.slice(3);
  else if (digits[0] === "0") return "INVALID";
  else if (digits.length === 10 && digits[0] >= "2") return "+1" + digits;
  else rest = digits;
  // Step 4: calling code (no code is a prefix of another).
  let code = "";
  for (const width of [3, 2, 1]) {
    const candidate = rest.slice(0, width);
    if (TABLE[candidate]) { code = candidate; break; }
  }
  if (!code) return "INVALID";
  const [trunk, lengths] = TABLE[code];
  let national = rest.slice(code.length);
  // Step 5: drop one trunk zero where the table says so.
  if (trunk && national[0] === "0") national = national.slice(1);
  // Step 6: length and leading-digit rules (Italy keeps its zero).
  if (!lengths.includes(national.length)) return "INVALID";
  if (national[0] === "0" && code !== "39") return "INVALID";
  if (code === "1" && national[0] < "2") return "INVALID";
  return "+" + code + national;
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const file = readdirSync(inputDir)[0];
const text = readFileSync(inputDir + "/" + file, "utf8");
const lines = text.split("\n");
if (lines.length && lines[lines.length - 1] === "") lines.pop();
const out = new Array<string>(lines.length);
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  if (line.endsWith("\r")) line = line.slice(0, -1);
  out[i] = normalize(line);
}
mkdirSync(outputDir, { recursive: true });
writeFileSync(outputDir + "/" + file.replace(/\.in$/, ".out"),
  out.length ? out.join("\n") + "\n" : "");
