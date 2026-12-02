function regression(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n,
    my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0,
    syy = 0,
    sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx,
      dy = ys[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const r = sxy / Math.sqrt(sxx * syy),
    byx = sxy / sxx,
    bxy = sxy / syy,
    ayx = my - byx * mx,
    axy = mx - bxy * my;
  return { n, mx, my, sxx, syy, sxy, r, byx, ayx, bxy, axy };
}
