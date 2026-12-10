function poissonArrivals(lambda, count, horizon) {
  const p = 0.001,
    dt = p / lambda,
    arr = [];
  for (let k = 1; arr.length < count && k * dt <= horizon; k++)
    if (Math.random() < p) arr.push(k * dt);
  return arr;
}

function logFact(n) {
  let s = 0;
  for (let k = 2; k <= n; k++) s += Math.log(k);
  return s;
}
const erlangPdf = (n, lambda, t) =>
  t <= 0
    ? 0
    : Math.exp(
        n * Math.log(lambda) +
          (n - 1) * Math.log(t) -
          lambda * t -
          logFact(n - 1),
      );
function erlangCdf(n, lambda, t) {
  if (t <= 0) return 0;
  let term = Math.exp(-lambda * t),
    s = term;
  for (let k = 1; k < n; k++) {
    term *= (lambda * t) / k;
    s += term;
  }
  return 1 - s;
}

function ksDistance(sample, cdf) {
  const x = Float64Array.from(sample).sort(),
    n = x.length;
  let d = 0;
  for (let i = 0; i < n; i++) {
    const F = cdf(x[i]);
    d = Math.max(d, Math.abs((i + 1) / n - F), Math.abs(F - i / n));
  }
  return d;
}
