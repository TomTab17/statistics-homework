const $ = (id) => document.getElementById(id);
const fmt = (x) => x.toLocaleString("en");
const sleep = () => new Promise((r) => setTimeout(r, 0));
const minus = (s) => String(s).replace(/-/g, "−");
function setS(key, text) {
  document
    .querySelectorAll(`[data-s="${key}"]`)
    .forEach((el) => (el.textContent = text));
}
const meanVar = (a) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return [m, a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)];
};
function niceStep(range, n = 5) {
  const raw = range / n,
    e = 10 ** Math.floor(Math.log10(raw)),
    f = raw / e;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * e;
}

function lineChart(svg, o) {
  const W = 460,
    H = o.h || 220,
    l = 36,
    r = 10,
    t = 10,
    b = 26;
  const X = (v) => l + ((v - o.x0) / (o.x1 - o.x0)) * (W - l - r),
    Y = (v) => H - b - ((v - o.y0) / (o.y1 - o.y0)) * (H - b - t);
  let h = `<defs><clipPath id="cp${svg.id}"><rect x="${l}" y="${t}" width="${W - l - r}" height="${H - b - t}"/></clipPath></defs>`;
  const ys = niceStep(o.y1 - o.y0, 4);
  for (let v = Math.ceil(o.y0 / ys) * ys; v <= o.y1 + 1e-9; v += ys)
    h += `<line class="g-line" x1="${l}" y1="${Y(v)}" x2="${W - r}" y2="${Y(v)}"/><text class="c-axt" x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${minus(+v.toFixed(2))}</text>`;
  for (const v of o.xt)
    h += `<text class="c-tick" x="${X(v)}" y="${H - 8}">${v}</text>`;
  h += `<g clip-path="url(#cp${svg.id})">`;
  for (const s of o.series)
    h += `<polyline class="${s.cls || ""}"${s.style ? ` style="${s.style}"` : ""} points="${s.pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}"/>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = h + "</g>";
}

const STEPS = 1000,
  M = 2000,
  TS = [1, 5];
let token = 0;

async function renderEx1() {
  const my = ++token,
    p = {
      T: 5,
      s0: 1,
      x0: 1,
      mu: 0.1,
      m: 1.5,
      sigma: +$("ss").value,
      theta: +$("st").value,
    };
  const show = simulatePaths(p, 15, STEPS),
    dt = show.dt,
    times = Array.from({ length: STEPS + 1 }, (_, k) => k * dt),
    every = (arr) =>
      Array.from(arr).flatMap((v, k) => (k % 5 === 0 ? [[times[k], v]] : [])),
    grid = times.filter((_, k) => k % 10 === 0),
    hue = (j) => `stroke: hsl(${(j * 360) / 15}, 65%, 58%)`;

  const gq = (t, z) =>
    p.s0 * Math.exp((p.mu - p.sigma ** 2 / 2) * t + z * p.sigma * Math.sqrt(t));
  const gTop = Math.max(gq(p.T, 1.96), ...show.gbm.map((a) => Math.max(...a)));
  lineChart($("fGBM"), {
    x0: 0,
    x1: p.T,
    y0: 0,
    y1: gTop * 1.05,
    xt: [0, 1, 2, 3, 4, 5],
    series: [
      ...show.gbm.map((a, j) => ({ cls: "pth", style: hue(j), pts: every(a) })),
      { cls: "mline", pts: grid.map((t) => [t, gbmMoments(p, t)[0]]) },
      { cls: "bnd", pts: grid.map((t) => [t, gq(t, 1.96)]) },
      { cls: "bnd", pts: grid.map((t) => [t, gq(t, -1.96)]) },
    ],
  });
  const oq = (t, z) => {
    const [m, v] = ouMoments(p, t);
    return m + z * Math.sqrt(v);
  };
  const lo = Math.min(...show.ou.map((a) => Math.min(...a)), oq(p.T, -1.96)),
    hi = Math.max(...show.ou.map((a) => Math.max(...a)), oq(p.T, 1.96)),
    pad = (hi - lo) * 0.06;
  lineChart($("fOU"), {
    x0: 0,
    x1: p.T,
    y0: lo - pad,
    y1: hi + pad,
    xt: [0, 1, 2, 3, 4, 5],
    series: [
      ...show.ou.map((a, j) => ({ cls: "pth", style: hue(j), pts: every(a) })),
      { cls: "mline", pts: grid.map((t) => [t, ouMoments(p, t)[0]]) },
      { cls: "bnd", pts: grid.map((t) => [t, oq(t, 1.96)]) },
      { cls: "bnd", pts: grid.map((t) => [t, oq(t, -1.96)]) },
    ],
  });

  const ks = TS.map((t) => Math.round(t / dt)),
    acc = { gbm: TS.map(() => []), ou: TS.map(() => []) };
  for (let j = 0; j < M; j += 200) {
    $("info1").textContent =
      `Simulating trajectory ${fmt(j + 1)} of ${fmt(M)}…`;
    await sleep();
    if (my !== token) return;
    const R = simulatePaths(p, 200, STEPS);
    for (const key of ["gbm", "ou"])
      R[key].forEach((a) => ks.forEach((k, i) => acc[key][i].push(a[k])));
  }
  $("info1").textContent =
    `M = ${fmt(M)} trajectories, ${fmt(STEPS)} slots each`;
  const c = (x, th) =>
    `${minus(x.toFixed(4))} <span class="dim">(${minus(th.toFixed(4))})</span>`;
  const rows = [];
  for (const [name, key, f] of [
    ["GBM", "gbm", gbmMoments],
    ["OU", "ou", ouMoments],
  ])
    TS.forEach((t, i) => {
      const [m, v] = meanVar(acc[key][i]),
        [tm, tv] = f(p, t);
      rows.push(
        `<tr><td>${name}</td><td>${t}</td><td class="c">${c(m, tm)}</td><td class="c">${c(v, tv)}</td></tr>`,
      );
    });
  $("tM").innerHTML =
    `<thead><tr><th>Process</th><th><i class="nt">t</i></th><th>Mean (theory)</th><th>Variance (theory)</th></tr></thead><tbody>${rows.join("")}</tbody>`;
}

const LAMS = [1, 2];
const binomPmf = (n, p, x) =>
  x > n
    ? 0
    : Math.exp(
        logFact[n] -
          logFact[x] -
          logFact[n - x] +
          x * Math.log(p) +
          (n - x) * Math.log(1 - p),
      );

function renderEx2() {
  const n = +$("sn").value,
    box = $("fB"),
    X = 9;
  box.innerHTML = "";
  LAMS.forEach((lam, i) => {
    const a = Array.from({ length: X }, (_, x) => binomPmf(n, lam / n, x)),
      q = Array.from({ length: X }, (_, x) => poissonPmf(lam, x)),
      W = 460,
      H = 150,
      l = 8,
      r = 8,
      t = 10,
      b = 24,
      ymax = Math.max(...a, ...q) * 1.08,
      cw = (W - l - r) / X,
      Y = (v) => H - b - (v / ymax) * (H - b - t);
    let h = `<line class="g-line" x1="${l}" y1="${Y(0)}" x2="${W - r}" y2="${Y(0)}"/>`;
    for (let x = 0; x < X; x++) {
      const x0 = l + x * cw;
      h += `<rect class="c-bar" x="${(x0 + cw * 0.14).toFixed(1)}" y="${Y(a[x]).toFixed(1)}" width="${(cw * 0.34).toFixed(1)}" height="${(Y(0) - Y(a[x])).toFixed(1)}"/>`;
      h += `<rect class="c-bar2" x="${(x0 + cw * 0.52).toFixed(1)}" y="${Y(q[x]).toFixed(1)}" width="${(cw * 0.34).toFixed(1)}" height="${(Y(0) - Y(q[x])).toFixed(1)}"/>`;
      h += `<text class="c-tick" x="${(x0 + cw / 2).toFixed(1)}" y="${H - 7}">${x}</text>`;
    }
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<small>N<sub>${i + 1}</sub>, λ<sub>${i + 1}</sub> = ${lam}</small>`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = h;
    cell.appendChild(svg);
    box.appendChild(cell);
  });
}

function tvTable() {
  const rows = [];
  let last = 0;
  for (const n of [5, 10, 100, 1000, 10000]) {
    const d = totalVariation(n, LAMS, 40);
    last = n * d;
    rows.push(
      `<tr><td>${fmt(n)}</td><td class="c">${d.toExponential(3)}</td><td class="c">${(n * d).toFixed(3)}</td><td class="c">${minus((-(LAMS[0] * LAMS[1]) / n).toExponential(1))}</td></tr>`,
    );
  }
  $("tTV").innerHTML =
    `<thead><tr><th><i class="nt">n</i></th><th><i class="nt">d</i></th><th><i class="nt">n · d</i></th><th>Cov(N<sub>1</sub>, N<sub>2</sub>)</th></tr></thead><tbody>${rows.join("")}</tbody>`;
  setS("ntv", last.toFixed(2));
}

const poisTail = (lam, test) => {
  let s = 0;
  for (let x = 0; x < 100; x++) if (test(x)) s += poissonPmf(lam, x);
  return s;
};
const DISTS = [
  {
    name: "N(0, 1)",
    cls: "s1",
    cheb: (k) => 2 * normcdf(-k),
  },
  {
    name: "Exp(1)",
    cls: "s2",
    markov: (c) => Math.exp(-c),
    cheb: (k) => Math.exp(-(1 + k)) + (k < 1 ? 1 - Math.exp(-(1 - k)) : 0),
  },
  {
    name: "Uniform(0, 1)",
    cls: "s3",
    markov: (c) => Math.max(0, 1 - 0.5 * c),
    cheb: (k) => Math.max(0, 1 - (2 * k) / Math.sqrt(12)),
  },
  {
    name: "Poisson(4)",
    cls: "s4",
    markov: (c) => poisTail(4, (x) => x >= 4 * c - 1e-9),
    cheb: (k) => poisTail(4, (x) => Math.abs(x - 4) >= 2 * k - 1e-9),
  },
];

function renderEx3() {
  const C = [1.5, 2, 3],
    K = [1.5, 2, 3],
    f = (v) => (v === 0 ? "0" : v < 1e-3 ? v.toExponential(1) : v.toFixed(4));
  $("tMk").innerHTML =
    `<thead><tr><th>Distribution</th>${C.map((c) => `<th><i class="nt">c</i> = ${c}<br />bound ${(1 / c).toFixed(3)}</th>`).join("")}</tr></thead><tbody>` +
    DISTS.filter((d) => d.markov)
      .map(
        (d) =>
          `<tr><td>${d.name}</td>${C.map((c) => `<td class="c">${f(d.markov(c))}</td>`).join("")}</tr>`,
      )
      .join("") +
    "</tbody>";
  $("tCh").innerHTML =
    `<thead><tr><th>Distribution</th>${K.map((k) => `<th><i class="nt">k</i> = ${k}<br />bound ${(1 / k ** 2).toFixed(3)}</th>`).join("")}</tr></thead><tbody>` +
    DISTS.map(
      (d) =>
        `<tr><td>${d.name}</td>${K.map((k) => `<td class="c">${f(d.cheb(k))}</td>`).join("")}</tr>`,
    ).join("") +
    "</tbody>";

  const ks = Array.from({ length: 301 }, (_, i) => 1 + (3 * i) / 300);
  lineChart($("fC"), {
    h: 250,
    x0: 1,
    x1: 4,
    y0: 0,
    y1: 1,
    xt: [1, 1.5, 2, 2.5, 3, 3.5, 4],
    series: [
      { cls: "bnd", pts: ks.map((k) => [k, 1 / k ** 2]) },
      ...DISTS.map((d) => ({
        cls: `ln ${d.cls}`,
        pts: ks.map((k) => [k, d.cheb(k)]),
      })),
    ],
  });
  $("lC").innerHTML =
    `<span><i class="bd"></i>Bound 1/k²</span>` +
    DISTS.map((d) => `<span><i class="${d.cls}"></i>${d.name}</span>`).join("");
}

$("ss").onchange = renderEx1;
$("st").onchange = renderEx1;
$("sn").onchange = renderEx2;

const tabs = [...document.querySelectorAll('[role="tab"]')];
const IDS = tabs.map((t) => t.getAttribute("aria-controls"));
function show(id, push) {
  for (const t of tabs) {
    const on = t.getAttribute("aria-controls") === id;
    t.setAttribute("aria-selected", on);
    $(t.getAttribute("aria-controls")).hidden = !on;
  }
  if (push) history.replaceState(null, "", "#" + id);
}
const fromHash = () => {
  const h = location.hash.slice(1);
  return IDS.includes(h) ? h : "ex1";
};
tabs.forEach((t) =>
  t.addEventListener("click", () => show(t.getAttribute("aria-controls"), 1)),
);
show(fromHash());
addEventListener("hashchange", () => show(fromHash()));
renderEx2();
tvTable();
renderEx3();
renderEx1();
