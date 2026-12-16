const logFact = [0];
for (let k = 1; k <= 100000; k++) logFact.push(logFact[k - 1] + Math.log(k));

function multinomialPmf(n, lams, xs) {
  const s = xs.reduce((a, b) => a + b, 0);
  if (s > n) return 0;
  let l = logFact[n] - logFact[n - s],
    rest = 1;
  xs.forEach((x, i) => {
    const p = lams[i] / n;
    l += x * Math.log(p) - logFact[x];
    rest -= p;
  });
  return Math.exp(l + (n - s) * Math.log(rest));
}

const poissonPmf = (lam, x) => Math.exp(-lam + x * Math.log(lam) - logFact[x]);

function totalVariation(n, lams, max) {
  let d = 0;
  for (let a = 0; a <= max; a++)
    for (let b = 0; b <= max; b++)
      d += Math.abs(
        multinomialPmf(n, lams, [a, b]) -
          poissonPmf(lams[0], a) * poissonPmf(lams[1], b),
      );
  return d / 2;
}

const SQRT2PI = Math.sqrt(2 * Math.PI);
const phi = (x) => Math.exp((-x * x) / 2) / SQRT2PI;
function normcdf(x) {
  const a = Math.abs(x);
  if (a < 2.5) {
    let t = x,
      s = x;
    for (let k = 1; Math.abs(t) > 1e-17 * Math.abs(s); k++) {
      t *= (x * x) / (2 * k + 1);
      s += t;
    }
    return 0.5 + phi(x) * s;
  }
  let f = a,
    c = a,
    d = 0;
  for (let k = 1; k < 500; k++) {
    d = 1 / (a + k * d);
    c = a + k / c;
    f *= c * d;
    if (Math.abs(c * d - 1) < 1e-16) break;
  }
  const tail = phi(a) / f;
  return x < 0 ? tail : 1 - tail;
}
