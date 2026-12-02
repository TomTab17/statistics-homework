const $ = (id) => document.getElementById(id);
function setS(key, text) {
  document
    .querySelectorAll(`[data-s="${key}"]`)
    .forEach((el) => (el.textContent = text));
}
const normal = () =>
  Math.sqrt(-2 * Math.log(1 - Math.random())) *
  Math.cos(2 * Math.PI * Math.random());
const minus = (v) => String(v).replace("-", "−");

function panels() {
  const box = $("fR"),
    N = 300,
    W = 200,
    H = 200,
    p = 10;
  box.innerHTML = "";
  for (const rho of [0.9, 0.5, 0, "sq"]) {
    const xs = [],
      ys = [];
    for (let i = 0; i < N; i++) {
      if (rho === "sq") {
        const x = 2 * Math.random() - 1;
        xs.push(x);
        ys.push(x * x);
      } else {
        const x = normal();
        xs.push(x);
        ys.push(rho * x + Math.sqrt(1 - rho * rho) * normal());
      }
    }
    const R = regression(xs, ys),
      [x0, x1] = [Math.min(...xs), Math.max(...xs)],
      [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const X = (v) => p + ((v - x0) / (x1 - x0)) * (W - 2 * p),
      Y = (v) => H - p - ((v - y0) / (y1 - y0)) * (H - 2 * p);
    let h = `<rect class="frame" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6"/>`;
    for (let i = 0; i < N; i++)
      h += `<circle class="pt" cx="${X(xs[i]).toFixed(1)}" cy="${Y(ys[i]).toFixed(1)}" r="2.2"/>`;
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<small>${rho === "sq" ? "y = x²" : `ρ = ${rho}`}, r = ${minus((Math.abs(R.r) < 0.005 ? 0 : R.r).toFixed(2))}</small>`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = h;
    cell.appendChild(svg);
    box.appendChild(cell);
  }
}

function galton(R) {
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
  const X = (v) => l + ((v - x0) / (x1 - x0)) * (W - l - r),
    Y = (v) => H - b - ((v - y0) / (y1 - y0)) * (H - b - t);
  const cnt = new Map();
  for (const [x, y] of GALTON) {
    const k = `${x},${y}`;
    cnt.set(k, (cnt.get(k) || 0) + 1);
  }
  let h = `<defs><clipPath id="cpG"><rect x="${l}" y="${t}" width="${W - l - r}" height="${H - b - t}"/></clipPath></defs>`;
  for (let v = 64; v <= 74; v += 2)
    h += `<line class="g-line" x1="${X(v)}" y1="${t}" x2="${X(v)}" y2="${H - b}"/><text class="c-tick" x="${X(v)}" y="${H - 9}">${v}</text>`;
  for (let v = 62; v <= 74; v += 2)
    h += `<line class="g-line" x1="${l}" y1="${Y(v)}" x2="${W - r}" y2="${Y(v)}"/><text class="c-axt" x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`;
  for (const [k, c] of cnt) {
    const [x, y] = k.split(",").map(Number);
    h += `<circle class="pt" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${(1.6 * Math.sqrt(c)).toFixed(1)}"/>`;
  }
  h += `<g clip-path="url(#cpG)">`;
  h += `<line class="ln l2" x1="${X(x0)}" y1="${Y(R.ayx + R.byx * x0)}" x2="${X(x1)}" y2="${Y(R.ayx + R.byx * x1)}"/>`;
  h += `<line class="ln l3" x1="${X(R.axy + R.bxy * y0)}" y1="${Y(y0)}" x2="${X(R.axy + R.bxy * y1)}" y2="${Y(y1)}"/>`;
  h += `</g><circle class="mean" cx="${X(R.mx)}" cy="${Y(R.my)}" r="4.5"/>`;
  $("fG").setAttribute("viewBox", `0 0 ${W} ${H}`);
  $("fG").innerHTML = h;
}

function tables(R) {
  const rows = (id, data) =>
    ($(id).innerHTML =
      `<tbody>` +
      data
        .map(([k, v]) => `<tr><td>${k}</td><td class="c">${v}</td></tr>`)
        .join("") +
      `</tbody>`);
  const f = (v, d = 4) => minus(v.toFixed(d));
  rows("tS", [
    ["n", R.n],
    ["x̄, ȳ", `${f(R.mx)}, ${f(R.my)}`],
    [
      "s<sub>x</sub>, s<sub>y</sub>",
      `${f(Math.sqrt(R.sxx / R.n))}, ${f(Math.sqrt(R.syy / R.n))}`,
    ],
    ["s<sub>xy</sub>", f(R.sxy / R.n)],
    ["r", f(R.r)],
    ["y on x", `ŷ = ${f(R.ayx, 2)} + ${f(R.byx)} x`],
    ["x on y", `x̂ = ${f(R.axy, 2)} + ${f(R.bxy)} y`],
  ]);
  const g = Math.sign(R.sxy) * Math.sqrt(R.byx * R.bxy);
  rows("tV", [
    ["b", f(R.byx, 10)],
    ["b′", f(R.bxy, 10)],
    ["b · b′", f(R.byx * R.bxy, 10)],
    ["r²", f(R.r * R.r, 10)],
    ["sign(s<sub>xy</sub>) √(b b′)", f(g, 10)],
    ["r", f(R.r, 10)],
    [
      "|r − sign(s<sub>xy</sub>) √(b b′)|",
      Math.abs(R.r - g) ? Math.abs(R.r - g).toExponential(1) : "0",
    ],
  ]);
  setS("byx", R.byx.toFixed(2));
}

const G = regression(
  GALTON.map((p) => p[0]),
  GALTON.map((p) => p[1]),
);
panels();
galton(G);
tables(G);
