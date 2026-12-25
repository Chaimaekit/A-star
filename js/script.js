const W = 30, H = 20, CS = 20, N = W * H;
let t = new Uint8Array(N), S = 3 + 10 * W, G = 26 + 10 * W, tool = 1, pred = null, locked = null, score = [0, 0], running = false;

const A = [
  { id: 'bfs', run: bfs, name: 'BFS', sub: 'ignores costs',
    pal: { dark: { col: '#6fa8fa', closed: '#3b6291', dot: '#8bc4ff' }, light: { col: '#2563c9', closed: '#7fa8e8', dot: '#1d4ed8' } } },
  { id: 'dij', run: dijkstra, name: 'Dijkstra', sub: 'cheapest so far',
    pal: { dark: { col: '#e4eafb', closed: '#5e6d92', dot: '#b8cff2' }, light: { col: '#6a4fc4', closed: '#a99be0', dot: '#5b3fc0' } } },
  { id: 'ast', run: astar, name: 'A*', sub: 'cost so far + estimate',
    pal: { dark: { col: '#f2b963', closed: '#b37f40', dot: '#f7bd6e' }, light: { col: '#b86a05', closed: '#f0b765', dot: '#b45309' } } },
  { id: 'gre', run: greedy, name: 'Greedy', sub: 'estimate only',
    pal: { dark: { col: '#3ecab5', closed: '#2b7b75', dot: '#57e2ce' }, light: { col: '#0b8a76', closed: '#6fd0c0', dot: '#047857' } } }
];

const THEME = {
  dark: { under: 'rgba(0, 0, 0, 0.35)', line: '#f8fafc', glow: 'rgba(248, 250, 252, 0.35)', ring: '#f8fafc', start: '#34d399', goal: '#f85c5c' },
  light: { under: 'rgba(255, 255, 255, 0.85)', line: '#151a3b', glow: 'rgba(21, 26, 59, 0.2)', ring: '#151a3b', start: '#16a34a', goal: '#dc2626' }
};
const theme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

const cst = i => t[i] === 2 ? 5 : 1;
const hh = i => Math.abs(i % W - G % W) + Math.abs((i / W | 0) - (G / W | 0));
let R = [];

function mk(a) {
  const g = new Float32Array(N).fill(Infinity);
  g[S] = 0;
  return { a, open: [S], inO: new Uint8Array(N).fill(0), g, par: new Int32Array(N).fill(-1), cl: new Uint8Array(N), ord: new Float32Array(N), n: 1, exp: 0, done: false, found: false, path: [], cost: 0, rank: 0 };
}

// ---------- The four algorithms ----------

// BFS: oldest discovered node first. Ignores costs.
function bfs(r) {
  expandNext(r, i => r.ord[i], keepFirstRoute);
}

// Dijkstra: lowest cost so far, g(n).
function dijkstra(r) {
  expandNext(r, i => r.g[i], keepCheapestRoute);
}

// A*: lowest g(n) + h(n). The 0.001 term only breaks ties.
function astar(r) {
  expandNext(r, i => r.g[i] + hh(i) + hh(i) * 0.001, keepCheapestRoute);
}

// Greedy: lowest estimate to the goal, h(n).
function greedy(r) {
  expandNext(r, hh, keepFirstRoute);
}

function step(r) {
  r.a.run(r);
}

// ---------- Shared functions ----------
function addToFrontier(r, from, ni) {
  r.g[ni] = r.g[from] + cst(ni);
  r.par[ni] = from;
  r.cl[ni] = 0;
  if (!r.inO[ni]) {
    r.open.push(ni);
    r.inO[ni] = 1;
  }
}

// BFS and Greedy: a node is added once and never updated.
function keepFirstRoute(r, from, ni) {
  if (r.g[ni] !== Infinity) return;
  r.ord[ni] = r.n++;
  addToFrontier(r, from, ni);
}

// Dijkstra and A*: update a node when a cheaper route appears.
function keepCheapestRoute(r, from, ni) {
  if (r.g[from] + cst(ni) < r.g[ni]) addToFrontier(r, from, ni);
}

function expandNext(r, key, addNeighbour) {
  if (r.done) return;
  if (!r.open.length) { r.done = true; return; }
  let b = 0, bk = Infinity;
  for (let j = 0; j < r.open.length; j++) {
    const k = key(r.open[j]);
    if (k < bk) { bk = k; b = j; }
  }
  const i = r.open.splice(b, 1)[0];
  r.inO[i] = 0;
  r.cl[i] = 1;
  r.exp++;
  if (i === G) {
    r.done = r.found = true;
    let c = i, cost = 0;
    while (c !== -1) {
      r.path.push(c);
      if (c !== S) cost += cst(c);
      c = r.par[c];
    }
    r.cost = cost;
    return;
  }
  const x = i % W, y = i / W | 0, nb = [];
  if (x > 0) nb.push(i - 1);
  if (x < W - 1) nb.push(i + 1);
  if (y > 0) nb.push(i - W);
  if (y < H - 1) nb.push(i + W);
  for (const ni of nb) {
    if (t[ni] !== 1) addNeighbour(r, i, ni);
  }
}

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function draw(r) {
  const c = r.cv, x = c.getContext('2d');
  const cl = css('--cell'), gr = css('--grid'), wl = css('--wall'), md = css('--mud');
  const th = THEME[theme()], pl = r.a.pal[theme()];
  x.fillStyle = gr;
  x.fillRect(0, 0, W * CS, H * CS);

  for (let i = 0; i < N; i++) {
    const px = (i % W) * CS, py = (i / W | 0) * CS;
    if (t[i] === 1) {
      x.fillStyle = wl;
      x.fillRect(px + 0.5, py + 0.5, CS - 1, CS - 1);
    } else {
      x.fillStyle = t[i] === 2 ? md : cl;
      x.fillRect(px + 0.5, py + 0.5, CS - 1, CS - 1);
      if (r.cl[i]) {
        x.globalAlpha = 0.62;
        x.fillStyle = pl.closed;
        x.fillRect(px + 0.5, py + 0.5, CS - 1, CS - 1);
        x.globalAlpha = 1;
      }
      if (r.inO[i]) {
        x.fillStyle = pl.dot;
        x.beginPath();
        x.arc(px + CS / 2, py + CS / 2, CS * 0.22, 0, Math.PI * 2);
        x.fill();
      }
    }
  }

  if (r.found) {
    x.save();
    x.lineJoin = 'round';
    x.lineCap = 'round';
    x.beginPath();
    r.path.forEach((p, k) => {
      const px = (p % W) * CS + CS / 2, py = (p / W | 0) * CS + CS / 2;
      k ? x.lineTo(px, py) : x.moveTo(px, py);
    });
    x.strokeStyle = th.under;
    x.lineWidth = Math.max(4, CS * 0.25);
    x.stroke();

    x.strokeStyle = th.line;
    x.lineWidth = Math.max(2.2, CS * 0.14);
    x.shadowColor = th.glow;
    x.shadowBlur = 4;
    x.stroke();
    x.restore();
  }

  for (const [p, col] of [[S, th.start], [G, th.goal]]) {
    x.fillStyle = col;
    x.beginPath();
    x.arc((p % W) * CS + CS / 2, (p / W | 0) * CS + CS / 2, CS * 0.36, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = th.ring;
    x.lineWidth = 1.8;
    x.stroke();
  }

  r.st.innerHTML =
    `<span><i>expanded</i> <b>${r.exp}</b></span>` +
    `<span><i>path cost</i> <b>${r.found ? r.cost : r.done ? 'none' : '–'}</b></span>` +
    `<span><i>status</i> <b>${r.done ? (r.found ? 'done' : 'no path') : running ? 'searching…' : 'ready'}</b></span>`;
}

function build() {
  const P = document.getElementById('panels'), Q = document.getElementById('preds');
  A.forEach(a => {
    const d = document.createElement('div');
    d.className = 'panel';
    d.innerHTML = `<div class="ph"><b class="ph-name">${a.name}</b><span>${a.sub}</span></div><div class="canvas-wrap"><canvas width="${W * CS}" height="${H * CS}"></canvas></div><div class="st"></div>`;
    P.appendChild(d);
    a.el = d;
    a.cv = d.querySelector('canvas');
    a.stEl = d.querySelector('.st');

    const b = document.createElement('button');
    b.textContent = a.name;
    b.onclick = () => {
      if (running) return;
      pred = a.id;
      [...Q.children].forEach(c => c.classList.toggle('on', c === b));
    };
    Q.appendChild(b);

    const cv = a.cv;
    let drag = null;
    const cell = e => {
      const r = cv.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / r.width * W);
      const y = Math.floor((e.clientY - r.top) / r.height * H);
      return x < 0 || y < 0 || x >= W || y >= H ? -1 : x + y * W;
    };
    cv.onpointerdown = e => {
      if (running) return;
      const i = cell(e);
      if (i < 0) return;
      cv.setPointerCapture(e.pointerId);
      drag = i === S ? 's' : i === G ? 'g' : 'p';
      paint(i, drag);
    };
    cv.onpointermove = e => {
      if (!drag) return;
      const i = cell(e);
      if (i >= 0) paint(i, drag);
    };
    cv.onpointerup = cv.onpointercancel = () => drag = null;
  });
}

function paint(i, m) {
  if (m === 's') {
    if (i !== G && t[i] !== 1) S = i;
  } else if (m === 'g') {
    if (i !== S && t[i] !== 1) G = i;
  } else if (i !== S && i !== G && t[i] !== tool) {
    t[i] = tool;
    document.querySelectorAll('#tools button[data-p]').forEach(x => x.classList.remove('on'));
  }
  resetRun();
}

function resetRun() {
  running = false;
  locked = null;
  document.getElementById('msg').innerHTML = '';
  R = A.map(a => {
    const r = mk(a);
    r.cv = a.cv;
    r.st = a.stEl;
    return r;
  });
  A.forEach(a => a.el.classList.remove('win'));
  R.forEach(draw);
  document.getElementById('race').textContent = 'Race';
}

function preset(p) {
  t.fill(0);
  const set = (x, y, v = 1) => t[x + y * W] = v;
  S = 3 + 10 * W;
  G = 26 + 10 * W;
  if (p === 'trap') {
    S = 8 + 10 * W;
    for (let y = 5; y <= 15; y++) set(11, y);
    for (let x = 5; x <= 11; x++) { set(x, 5); set(x, 15); }
  }
  if (p === 'mud') {
    for (let x = 10; x <= 20; x++) for (let y = 3; y <= 17; y++) set(x, y, 2);
  }
  if (p === 'gap') {
    for (let y = 0; y < H; y++) if (y !== 16) set(14, y);
  }
  if (p === 'rand') {
    for (let i = 0; i < N; i++) if (i !== S && i !== G) {
      const r = Math.random();
      t[i] = r < 0.25 ? 1 : r < 0.33 ? 2 : 0;
    }
  }
  resetRun();
}

function finish() {
  running = false;
  document.getElementById('race').textContent = 'Race';
  const f = R.filter(r => r.found);
  if (!f.length) {
    msg('No algorithm found a path. The goal is walled off.');
    return;
  }
  const opt = Math.min(...f.map(r => r.cost));
  const good = f.filter(r => r.cost <= opt + 1e-6).sort((a, b) => a.exp - b.exp || (b.a.id === 'ast') - (a.a.id === 'ast'));
  const w = good[0];
  w.a.el.classList.add('win');
  let s = `<strong>${w.a.name}</strong> wins: shortest path (cost ${opt}) with only ${w.exp} nodes expanded.`;
  const subs = f.filter(r => r.cost > opt + 1e-6).map(r => `${r.a.name} found a path of cost ${r.cost}, which is not the shortest`);
  if (subs.length) s += ' ' + subs.join('; ') + '.';
  const ast = R[2], dj = R[1];
  if (ast.found && dj.exp > 0) {
    s += ` A* expanded ${Math.round(100 - ast.exp / dj.exp * 100)}% fewer nodes than Dijkstra for the same optimal result.`
      .replace(/-?\d+% fewer/, m => parseInt(m) < 0 ? Math.abs(parseInt(m)) + '% more' : m);
  }
  if (locked) {
    score[1]++;
    if (locked === w.a.id) {
      score[0]++;
      s += ' <strong>You called it!</strong>';
    } else {
      s += ` You predicted ${A.find(a => a.id === locked).name}.`;
    }
    document.getElementById('score').textContent = `Score ${score[0]} / ${score[1]}`;
  }
  msg(s);
}

const msg = h => document.getElementById('msg').innerHTML = h;

const spdInput = document.getElementById('spd');
const spdVal = document.getElementById('spdVal');
function updateSpeedUI() {
  const pct = +spdInput.value;
  spdVal.textContent = pct + '%';
  spdInput.style.setProperty('--pct', pct + '%');
}
spdInput.addEventListener('input', updateSpeedUI);
updateSpeedUI();

let acc = 0;
function loop() {
  if (running) {
    acc += 0.2 + Math.pow(+spdInput.value / 100, 2) * 8;
    let n = Math.floor(acc);
    acc -= n;
    while (n-- > 0) R.forEach(step);
    R.forEach(draw);
    if (R.every(r => r.done)) finish();
  }
  requestAnimationFrame(loop);
}

document.getElementById('race').onclick = function () {
  if (running) {
    running = false;
    this.textContent = 'Resume';
    return;
  }
  if (R.every(r => r.done)) resetRun();
  if (R.every(r => r.exp === 0)) locked = pred;
  running = true;
  this.textContent = 'Pause';
};

document.getElementById('reset').onclick = resetRun;

document.querySelectorAll('#tools button').forEach(b => b.onclick = () => {
  if (b.dataset.p) {
    preset(b.dataset.p);
    document.querySelectorAll('#tools button[data-p]').forEach(x => x.classList.toggle('on', x === b));
    return;
  }
  tool = +b.dataset.t;
  document.querySelectorAll('#tools button[data-t]').forEach(x => x.classList.toggle('on', x === b));
});

function applyTheme(t, save) {
  document.documentElement.setAttribute('data-theme', t);
  if (save) { try { localStorage.setItem('astar-theme', t); } catch (e) {} }
  const btn = document.getElementById('themeBtn');
  if (btn) btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  A.forEach(a => { if (a.el) a.el.querySelector('.ph-name').style.color = a.pal[t].col; });
  R.forEach(draw);
}

document.getElementById('themeBtn').onclick = () => applyTheme(theme() === 'light' ? 'dark' : 'light', true);

// follow the system theme until the visitor picks one manually
if (window.matchMedia) {
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    let saved = null;
    try { saved = localStorage.getItem('astar-theme'); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'light' : 'dark', false);
  });
}

build();
preset('trap');
applyTheme(theme(), false);
loop();