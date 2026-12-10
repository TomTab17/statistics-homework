function polyfit(xs, ys, deg) {
  const n = xs.length,
    k = deg + 1,
    m = xs.reduce((s, v) => s + v, 0) / n,
    A = Array.from({ length: k }, () => new Array(k + 1).fill(0));
  for (let i = 0; i < n; i++) {
    const p = Array.from({ length: k }, (_, j) => (xs[i] - m) ** j);
    for (let r = 0; r < k; r++) {
      for (let c = 0; c < k; c++) A[r][c] += p[r] * p[c];
      A[r][k] += p[r] * ys[i];
    }
  }
  for (let c = 0; c < k; c++)
    for (let r = c + 1; r < k; r++) {
      const f = A[r][c] / A[c][c];
      for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
    }
  const g = new Array(k).fill(0);
  for (let r = k - 1; r >= 0; r--) {
    let s = A[r][k];
    for (let j = r + 1; j < k; j++) s -= A[r][j] * g[j];
    g[r] = s / A[r][r];
  }
  const f = (x) => g.reduce((s, gj, j) => s + gj * (x - m) ** j, 0);
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sse = 0,
    sst = 0;
  for (let i = 0; i < n; i++) {
    sse += (ys[i] - f(xs[i])) ** 2;
    sst += (ys[i] - my) ** 2;
  }
  const coef = g.map((_, j) =>
    g.reduce(
      (s, gk, q) => (q < j ? s : s + gk * binom(q, j) * (-m) ** (q - j)),
      0,
    ),
  );
  return { coef, f, sse, sst, r2: 1 - sse / sst };
}

function binom(q, j) {
  let b = 1;
  for (let i = 1; i <= j; i++) b = (b * (q - j + i)) / i;
  return b;
}
