// A* Arena benchmark. Usage: node benchmark.js   (script.js must be in the same folder)
// Runs the app's own mk/key/step/preset code, copied from script.js at run time, unmodified.
const fs = require('fs'), crypto = require('crypto');
const src = fs.readFileSync(__dirname + '/../js/script.js', 'utf8');
const cut = (from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to);
  if (a < 0 || b < 0) throw new Error('script.js layout changed: ' + from);
  return src.slice(a, b);
};
const code = cut('const W', 'const css =') + cut('function preset(', 'function finish(');

new Function('require', 'fs', 'crypto', 'src', 'dir', `
function resetRun() {}            // screen redraw, not needed here
${code}
const MAPS = 2000, SEED = 2026, REPEAT = 25;
let s = SEED;                     // seeded generator: same random maps on every run
Math.random = () => {
  s = (s + 0x6D2B79F5) | 0;
  let x = Math.imul(s ^ (s >>> 15), 1 | s);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const solve = a => { const r = mk(a); while (!r.done) step(r); return r; };
const median = v => v.sort((p, q) => p - q)[v.length >> 1];
const timed = (a, n = REPEAT) => {
  const t = [];
  for (let k = 0; k < n; k++) { const t0 = process.hrtime.bigint(); solve(a); t.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  return median(t);
};
A.forEach(a => { for (let k = 0; k < 200; k++) solve(a); });   // warm-up

const rows = ['map,algorithm,nodes_expanded,path_cost,median_ms'];
for (const p of ['open', 'trap', 'mud', 'gap']) {
  preset(p);
  for (const a of A) { const r = solve(a); rows.push([p, a.name, r.exp, r.cost, timed(a).toFixed(3)].join()); }
}
const sum = A.map(() => ({ exp: 0, cost: 0, ms: 0 }));
let solved = 0;
for (let m = 0; m < MAPS; m++) {
  preset('rand');
  const res = A.map(solve);
  if (!res[1].found) continue;
  if (res[2].cost !== res[1].cost) throw new Error('A* not optimal on map ' + m);
  solved++;
  res.forEach((r, i) => { sum[i].exp += r.exp; sum[i].cost += r.cost; sum[i].ms += timed(A[i], 5); });
}
A.forEach((a, i) => rows.push(['random_avg_' + solved, a.name, (sum[i].exp / solved).toFixed(1), (sum[i].cost / solved).toFixed(2), (sum[i].ms / solved).toFixed(3)].join()));
const chart = (file, head, f) => fs.writeFileSync(dir + '/' + file, 'Algorithme,' + head + '\\n' + [1, 0, 2, 3].map(i => A[i].name + ',' + f(sum[i])).join('\\n') + '\\n');
chart('chart_nodes.csv', 'Noeuds explores', v => Math.round(v.exp / solved));
chart('chart_time.csv', 'Temps (ms)', v => (v.ms / solved).toFixed(3));
fs.writeFileSync(dir + '/results.csv', rows.join('\\n') + '\\n');
console.log(rows.join('\\n'));
console.log('script.js sha256:', crypto.createHash('sha256').update(src).digest('hex'));
console.log('node', process.version, '| seed', SEED, '| solved', solved, 'of', MAPS);
`)(require, fs, crypto, src, __dirname + '/results');