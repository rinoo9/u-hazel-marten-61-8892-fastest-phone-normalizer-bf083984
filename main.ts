import { readFileSync, writeSync } from "node:fs";

// Country table: calling code -> min | max<<4 | trunk<<8.
// trunk 1 = strip one leading zero, 2 = keep it (Italy), 0 = zero is invalid.
const T: Record<string, number> = {
  "1": 170, "20": 424, "27": 409, "30": 170, "31": 409, "32": 408,
  "33": 409, "34": 153, "39": 694, "40": 409, "41": 409, "44": 425,
  "45": 136, "46": 407, "47": 136, "48": 153, "49": 438, "51": 408,
  "52": 170, "55": 442, "56": 153, "60": 424, "61": 409, "64": 424,
  "65": 136, "66": 408, "81": 425, "82": 424, "84": 425, "86": 442,
  "90": 426, "91": 426, "92": 425, "94": 409, "212": 409, "234": 424,
  "254": 409, "351": 153, "353": 407, "380": 409, "420": 153,
  "852": 136, "886": 408, "966": 409, "971": 408, "972": 408,
};

function lower(c: number): number {
  return c >= 65 && c <= 90 ? c + 32 : c;
}

// An extension marker at position i must run to the end of the line:
// x, ext, ext., extension or #, then 1-6 digits, blanks allowed around them.
function extOk(s: string, i: number): boolean {
  const n = s.length;
  let j = i;
  const c = lower(s.charCodeAt(j));
  if (c === 35 || c === 120) {
    j++;
  } else if (c === 101) {
    if (lower(s.charCodeAt(j + 1)) !== 120 || lower(s.charCodeAt(j + 2)) !== 116) return false;
    if (lower(s.charCodeAt(j + 3)) === 101 && lower(s.charCodeAt(j + 4)) === 110 &&
        lower(s.charCodeAt(j + 5)) === 115 && lower(s.charCodeAt(j + 6)) === 105 &&
        lower(s.charCodeAt(j + 7)) === 111 && lower(s.charCodeAt(j + 8)) === 110) {
      j += 9;
    } else {
      j += 3;
      if (s.charCodeAt(j) === 46) j++;
    }
  } else {
    return false;
  }
  while (j < n && (s.charCodeAt(j) === 32 || s.charCodeAt(j) === 9)) j++;
  let digits = 0;
  while (j < n) {
    const d = s.charCodeAt(j);
    if (d < 48 || d > 57) break;
    digits++;
    j++;
  }
  if (digits < 1 || digits > 6) return false;
  while (j < n) {
    const d = s.charCodeAt(j);
    if (d !== 32 && d !== 9 && d !== 13) return false;
    j++;
  }
  return true;
}

function normalize(line: string): string {
  let d = "";
  let plus = false;
  const n = line.length;
  for (let i = 0; i < n; i++) {
    const c = line.charCodeAt(i);
    if (c >= 48 && c <= 57) {
      d += line[i];
    } else if (c === 43) {
      if (plus || d.length > 0) return "INVALID";
      plus = true;
    } else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 ||
               c === 40 || c === 41 || c === 13) {
      // separator noise
    } else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      if (!extOk(line, i)) return "INVALID";
      break;
    } else {
      return "INVALID";
    }
  }
  if (d.length === 0) return "INVALID";
  let intl: string;
  if (plus) {
    intl = d;
  } else if (d.startsWith("00")) {
    intl = d.slice(2);
  } else if (d.startsWith("011")) {
    intl = d.slice(3);
  } else if (d.length === 10 && d.charCodeAt(0) >= 50) {
    return "+1" + d;
  } else if (d.length === 11 && d.charCodeAt(0) === 49 && d.charCodeAt(1) >= 50) {
    return "+" + d;
  } else {
    intl = d;
  }
  for (let len = 3; len >= 1; len--) {
    const cc = intl.slice(0, len);
    const v = T[cc];
    if (v === undefined) continue;
    let nat = intl.slice(len);
    const trunk = v >> 8;
    if (trunk === 1 && nat.charCodeAt(0) === 48) nat = nat.slice(1);
    if (nat.length < (v & 15) || nat.length > ((v >> 4) & 15)) return "INVALID";
    if (cc === "234" && nat.length === 9) return "INVALID";
    if (trunk !== 2 && nat.charCodeAt(0) === 48) return "INVALID";
    if (cc === "1" && nat.charCodeAt(0) < 50) return "INVALID";
    return "+" + cc + nat;
  }
  return "INVALID";
}

const input = readFileSync(0, "latin1");
const lines = input.split("\n");
if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
const out: string[] = new Array(lines.length);
for (let i = 0; i < lines.length; i++) out[i] = normalize(lines[i]);
if (out.length > 0) writeSync(1, out.join("\n") + "\n");
