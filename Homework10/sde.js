function simulatePaths(p, m, steps) {
  const dt = p.T / steps,
    sq = Math.sqrt(dt),
    gbm = [],
    ou = [];
  for (let j = 0; j < m; j++) {
    const s = new Float64Array(steps + 1),
      x = new Float64Array(steps + 1);
    s[0] = p.s0;
    x[0] = p.x0;
    for (let k = 0; k < steps; k++) {
      const dW = Math.random() < 0.5 ? sq : -sq;
      s[k + 1] = s[k] + p.mu * s[k] * dt + p.sigma * s[k] * dW;
      x[k + 1] = x[k] + p.theta * (p.m - x[k]) * dt + p.sigma * dW;
    }
    gbm.push(s);
    ou.push(x);
  }
  return { gbm, ou, dt };
}

const gbmMoments = (p, t) => [
  p.s0 * Math.exp(p.mu * t),
  p.s0 ** 2 * Math.exp(2 * p.mu * t) * (Math.exp(p.sigma ** 2 * t) - 1),
];
const ouMoments = (p, t) => [
  p.m + (p.x0 - p.m) * Math.exp(-p.theta * t),
  (p.sigma ** 2 * (1 - Math.exp(-2 * p.theta * t))) / (2 * p.theta),
];
