const $ = (id) => document.getElementById(id);
const fmt = (x) => x.toLocaleString("en");
const NS = "http://www.w3.org/2000/svg";
const sleep = () => new Promise((r) => setTimeout(r, 0));
const minus = (s) => String(s).replace("-", "−");
function setS(key, text) {
  document
    .querySelectorAll(`[data-s="${key}"]`)
    .forEach((el) => (el.textContent = text));
}
const meanVar = (a) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return [m, a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)];
};
function niceStep(range) {
  const raw = range / 5,
    e = 10 ** Math.floor(Math.log10(raw)),
    f = raw / e;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * e;
}

function pathsFigure(lambda) {
  const W = 460,
    H = 230,
    l = 30,
    r = 10,
    t = 10,
    b = 26,
    T = 10 / lambda,
    paths = Array.from({ length: 5 }, () =>
      poissonArrivals(lambda, Infinity, T),
    ),
    ymax = Math.max(16, ...paths.map((p) => p.length + 1));
  const X = (v) => l + (v / T) * (W - l - r),
    Y = (v) => H - b - (v / ymax) * (H - b - t);
  let h = "";
  for (let v = 0; v <= ymax; v += 4)
    h += `<line class="g-line" x1="${l}" y1="${Y(v)}" x2="${W - r}" y2="${Y(v)}"/><text class="c-axt" x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`;
  const st = niceStep(T);
  for (let v = 0; v <= T + 1e-9; v += st)
    h += `<text class="c-tick" x="${X(v)}" y="${H - 8}">${+v.toFixed(2)}</text>`;
  for (const p of paths) {
    let d = `M${X(0)},${Y(0)}`,
      k = 0;
    for (const s of p) d += `H${X(s).toFixed(1)}V${Y(++k).toFixed(1)}`;
    h += `<path class="pth" d="${d}H${X(T)}"/>`;
  }
  h += `<line class="ln l2" x1="${X(0)}" y1="${Y(0)}" x2="${X(T)}" y2="${Y(lambda * T)}"/>`;
  $("fP").setAttribute("viewBox", `0 0 ${W} ${H}`);
  $("fP").innerHTML = h;
}

function densityPlot(svg, sample, hi, pdf, o = {}) {
  const W = o.w || 460,
    H = o.h || 200,
    l = 8,
    r = 8,
    t = 10,
    b = 24,
    nb = 40,
    w = hi / nb,
    cnt = new Array(nb).fill(0);
  for (const v of sample) {
    const k = Math.floor(v / w);
    if (k < nb) cnt[k]++;
  }
  const dens = cnt.map((c) => c / (sample.length * w)),
    curve = Array.from({ length: 161 }, (_, i) => [
      (hi * i) / 160,
      pdf((hi * i) / 160),
    ]),
    ymax = Math.max(...dens, ...curve.map((c) => c[1])) * 1.08;
  const X = (v) => l + (v / hi) * (W - l - r),
    Y = (v) => H - b - (v / ymax) * (H - b - t);
  let h = `<line class="g-line" x1="${l}" y1="${Y(0)}" x2="${W - r}" y2="${Y(0)}"/>`;
  dens.forEach((d, i) => {
    if (d)
      h += `<rect class="c-bar" x="${(X(i * w) + 0.5).toFixed(1)}" y="${Y(d).toFixed(1)}" width="${(X((i + 1) * w) - X(i * w) - 1).toFixed(1)}" height="${(Y(0) - Y(d)).toFixed(1)}"/>`;
  });
  h += `<polyline class="crv" points="${curve.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}"/>`;
  const st = niceStep(hi);
  for (let v = 0; v <= hi + 1e-9; v += st)
    h += `<text class="c-tick" x="${X(v)}" y="${H - 7}">${+v.toFixed(2)}</text>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = h;
}

const M = 2000,
  SHOW = [2, 5, 10];
let token = 0;

async function renderEx1() {
  const my = ++token,
    lambda = +$("sl").value;
  pathsFigure(lambda);
  const S = [];
  for (let j = 0; j < M; j += 250) {
    $("info").textContent = `Simulating trajectory ${fmt(j + 1)} of ${fmt(M)}…`;
    await sleep();
    if (my !== token) return;
    for (let i = 0; i < 250; i++) S.push(poissonArrivals(lambda, 10, Infinity));
  }
  $("info").textContent = `m = ${fmt(M)} trajectories, 10 arrivals each`;
  const T = S.flatMap((s) => s.map((v, i) => v - (i ? s[i - 1] : 0)));

  densityPlot($("fT"), T, 6 / lambda, (t) => lambda * Math.exp(-lambda * t));
  const box = $("fS");
  box.innerHTML = "";
  for (const n of SHOW) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<small>n = ${n}</small>`;
    const svg = document.createElementNS(NS, "svg");
    cell.appendChild(svg);
    box.appendChild(cell);
    densityPlot(
      svg,
      S.map((s) => s[n - 1]),
      (n + 4.5 * Math.sqrt(n)) / lambda,
      (t) => erlangPdf(n, lambda, t),
      { h: 150 },
    );
  }

  const rows = [
    ["T<sub>i</sub>", T, 1, (t) => 1 - Math.exp(-lambda * t)],
    ...SHOW.map((n) => [
      `S<sub>${n}</sub>`,
      S.map((s) => s[n - 1]),
      n,
      (t) => erlangCdf(n, lambda, t),
    ]),
  ];
  let ok = 0;
  const c = (x, th) =>
    `${x.toFixed(3)} <span class="dim">(${+th.toFixed(3)})</span>`;
  $("tK").innerHTML =
    `<thead><tr><th></th><th><i class="nt">N</i></th><th>Mean</th><th>Variance</th><th><i class="nt">D</i></th><th>1.36/√<i class="nt">N</i></th></tr></thead><tbody>` +
    rows
      .map(([name, a, n, cdf]) => {
        const [m, v] = meanVar(a),
          d = ksDistance(a, cdf),
          crit = 1.36 / Math.sqrt(a.length);
        if (d < crit) ok++;
        return `<tr><td>${name}</td><td>${fmt(a.length)}</td><td class="c">${c(m, n / lambda)}</td><td class="c">${c(v, n / lambda ** 2)}</td><td class="c">${d.toFixed(4)}</td><td class="c">${crit.toFixed(4)}</td></tr>`;
      })
      .join("") +
    "</tbody>";
  $("kNote").textContent =
    ok === rows.length
      ? "All the distances are below the critical value, and means and variances match n/λ and n/λ²: the empirical distributions agree with Exp(λ) and Gamma(n, λ). The interarrival times come from all 10 gaps of every trajectory, so they form the larger sample."
      : `${ok} of ${rows.length} distances are below the critical value. At the 5% level about one test in twenty is expected to exceed it by chance.`;
}

function rFit(xs, ys, F) {
  const yh = xs.map(F.f),
    n = ys.length,
    my = ys.reduce((s, v) => s + v, 0) / n,
    mh = yh.reduce((s, v) => s + v, 0) / n;
  let sxy = 0,
    sxx = 0,
    syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (ys[i] - my) * (yh[i] - mh);
    sxx += (ys[i] - my) ** 2;
    syy += (yh[i] - mh) ** 2;
  }
  return (sxy * sxy) / (sxx * syy);
}

function renderEx2() {
  const X = GALTON.map((p) => p[0]),
    Y = GALTON.map((p) => p[1]),
    n = X.length;
  const fits = [
    ["Line, y on x", X, Y, 1, "y"],
    ["Parabola, y on x", X, Y, 2, "y"],
    ["Line, x on y", Y, X, 1, "x"],
    ["Parabola, x on y", Y, X, 2, "x"],
  ].map(([name, a, b, d, v]) => ({ name, d, v, a, b, F: polyfit(a, b, d) }));
  const eq = ({ F, v, d }) => {
    const [a, b, c] = F.coef,
      u = v === "y" ? "x" : "y",
      s = (k) => (k < 0 ? " − " : " + ");
    let t = `${v}̂ = ${a.toFixed(2)}${s(b)}${Math.abs(b).toFixed(4)} ${u}`;
    if (d === 2) t += `${s(c)}${Math.abs(c).toFixed(5)} ${u}²`;
    return minus(t);
  };
  $("tG").innerHTML =
    `<thead><tr><th>Model</th><th>Fitted curve</th><th>SSE</th><th>R²</th><th>Adjusted R²</th><th><i class="nt">r</i>(observed, fitted)²</th></tr></thead><tbody>` +
    fits
      .map(
        (q) =>
          `<tr><td>${q.name}</td><td class="c">${eq(q)}</td><td class="c">${q.F.sse.toFixed(1)}</td><td class="c">${q.F.r2.toFixed(4)}</td><td class="c">${(1 - ((1 - q.F.r2) * (n - 1)) / (n - q.d - 1)).toFixed(4)}</td><td class="c">${rFit(q.a, q.b, q.F).toFixed(4)}</td></tr>`,
      )
      .join("") +
    "</tbody>";
  setS("r2l", fits[0].F.r2.toFixed(4));
  setS("r2p", fits[1].F.r2.toFixed(4));
  setS("r2px", fits[3].F.r2.toFixed(4));

  const W = 460,
    H = 400,
    l = 36,
    r = 10,
    t = 10,
    b = 28,
    x0 = 63,
    x1 = 74,
    y0 = 61,
    y1 = 74.5;
  const PX = (v) => l + ((v - x0) / (x1 - x0)) * (W - l - r),
    PY = (v) => H - b - ((v - y0) / (y1 - y0)) * (H - b - t);
  const cnt = new Map();
  for (const [x, y] of GALTON)
    cnt.set(`${x},${y}`, (cnt.get(`${x},${y}`) || 0) + 1);
  let h = `<defs><clipPath id="cpG"><rect x="${l}" y="${t}" width="${W - l - r}" height="${H - b - t}"/></clipPath></defs>`;
  for (let v = 64; v <= 74; v += 2)
    h += `<line class="g-line" x1="${PX(v)}" y1="${t}" x2="${PX(v)}" y2="${H - b}"/><text class="c-tick" x="${PX(v)}" y="${H - 9}">${v}</text>`;
  for (let v = 62; v <= 74; v += 2)
    h += `<line class="g-line" x1="${l}" y1="${PY(v)}" x2="${W - r}" y2="${PY(v)}"/><text class="c-axt" x="${l - 6}" y="${PY(v) + 3.5}" text-anchor="end">${v}</text>`;
  for (const [k, c] of cnt) {
    const [x, y] = k.split(",").map(Number);
    h += `<circle class="pt" cx="${PX(x).toFixed(1)}" cy="${PY(y).toFixed(1)}" r="${(1.6 * Math.sqrt(c)).toFixed(1)}"/>`;
  }
  h += `<g clip-path="url(#cpG)">`;
  for (const [q, cls] of [
    [fits[0], "l3"],
    [fits[1], "l2"],
  ]) {
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const x = x0 + ((x1 - x0) * i) / 100;
      pts.push(`${PX(x).toFixed(1)},${PY(q.F.f(x)).toFixed(1)}`);
    }
    h += `<polyline class="ln ${cls}" points="${pts.join(" ")}"/>`;
  }
  h += `</g>`;
  $("fG").setAttribute("viewBox", `0 0 ${W} ${H}`);
  $("fG").innerHTML = h;

  const qx = Array.from({ length: 500 }, () => 2 * Math.random() - 1),
    qy = qx.map((x) => x * x + 0.05 * (Math.random() + Math.random() - 1));
  setS("qr2", polyfit(qx, qy, 1).r2.toFixed(3));
  setS("qR2", polyfit(qx, qy, 2).r2.toFixed(3));
}

$("sl").onchange = renderEx1;

const tabs = [...document.querySelectorAll('[role="tab"]')];
function show(id, push) {
  for (const t of tabs) {
    const on = t.getAttribute("aria-controls") === id;
    t.setAttribute("aria-selected", on);
    $(t.getAttribute("aria-controls")).hidden = !on;
  }
  if (push) history.replaceState(null, "", "#" + id);
}
tabs.forEach((t) =>
  t.addEventListener("click", () => show(t.getAttribute("aria-controls"), 1)),
);
show(location.hash === "#ex2" ? "ex2" : "ex1");
addEventListener("hashchange", () =>
  show(location.hash === "#ex2" ? "ex2" : "ex1"),
);
renderEx2();
renderEx1();
