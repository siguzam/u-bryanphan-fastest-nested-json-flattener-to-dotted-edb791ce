// Fastest nested JSON flattener to dotted CSV.
// Reads a JSON array of objects from /input/<id>.in, flattens nested
// plain objects with '.' keys, keeps arrays as compact JSON, null and
// missing fields as empty cells, header = all column names sorted in
// JavaScript default string order, rows in input order, RFC 4180
// quoting only where needed, LF line ends with a final LF.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });

function flatten(obj, prefix, row, cols) {
  for (const key of Object.keys(obj)) {
    const name = prefix ? prefix + '.' + key : key;
    const v = obj[key];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v, name, row, cols);
    } else {
      cols.add(name);
      row.set(name, v === null ? '' : Array.isArray(v) ? JSON.stringify(v) : String(v));
    }
  }
}

function cell(s) {
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

for (const name of readdirSync(inDir)) {
  if (!name.endsWith('.in')) continue;
  const rowsIn = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));
  const cols = new Set();
  const rows = [];
  for (const obj of rowsIn) {
    const row = new Map();
    flatten(obj, '', row, cols);
    rows.push(row);
  }
  const header = [...cols].sort(); // JS default order: UTF-16 code units
  let out = header.map(cell).join(',') + '\n';
  for (const row of rows) {
    const parts = new Array(header.length);
    for (let i = 0; i < header.length; i++) {
      const v = row.get(header[i]);
      parts[i] = v === undefined ? '' : cell(v);
    }
    out += parts.join(',') + '\n';
  }
  writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
}
