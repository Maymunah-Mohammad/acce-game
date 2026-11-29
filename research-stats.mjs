/**
 * محرّك الإحصاءات العلمية والبحثية الجاهزة للنشر الأكاديمي (HCI / ACM ASSETS / CHI / APA)
 * يحسب الإحصاءات الوصفية والاستدلالية (البارامترية واللابارامترية) بدقة رياضية موثّقة:
 * - Mean (M), Sample SD (Bessel n-1), SEM, 95% t-Confidence Interval
 * - Median (Mdn), Q1, Q3, IQR, Min, Max, Skewness, Excess Kurtosis
 * - Pearson r (t, two-tailed p) & Spearman rho (rank correlation)
 * - One-Way ANOVA (F, df1, df2, p-value, Eta-squared η²)
 * - Kruskal–Wallis H-test (H, df, p-value, Epsilon-squared ε²)
 */

/* دالة غاما اللوغاريتمية (تقريب Lanczos عالي الدقة لحساب توزيعات t و F و Chi-Square) */
function logGamma(z) {
  const g = 7;
  const p = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i += 1) {
    x += p[i] / (zm + i);
  }
  const t = zm + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

/* دالة بيتا غير المكتملة المنتظمة I_x(a, b) بطريقة Lentz المستمرة */
function betacf(a, b, x) {
  const MAXIT = 200;
  const EPS = 3e-12;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function regularizedBeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/* دالة غاما غير المكتملة العليا Q(a, x) لحساب p-value لتوزيع Chi-Square */
function gammaP(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n <= 200; n += 1) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
  }
  let b = x + 1 - a;
  let c = 1 / 1e-300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 200; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-12) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

export function studentTTwoTailedP(tStat, df) {
  if (!Number.isFinite(tStat) || !Number.isFinite(df) || df <= 0) return null;
  const x = df / (df + tStat * tStat);
  return Math.max(0, Math.min(1, regularizedBeta(x, df / 2, 0.5)));
}

export function fDistUpperP(fStat, df1, df2) {
  if (!Number.isFinite(fStat) || fStat < 0 || df1 <= 0 || df2 <= 0) return null;
  if (fStat === 0) return 1;
  const x = df2 / (df2 + df1 * fStat);
  return Math.max(0, Math.min(1, regularizedBeta(x, df2 / 2, df1 / 2)));
}

export function chiSquareUpperP(chi2, df) {
  if (!Number.isFinite(chi2) || chi2 < 0 || df <= 0) return null;
  if (chi2 === 0) return 1;
  return Math.max(0, Math.min(1, 1 - gammaP(df / 2, chi2 / 2)));
}

/* القيمة الحرجة t_{0.975, df} لحساب فترة الثقة 95% بدقة (البحث الثنائي فوق توزيع t) */
export function tCritical95(df) {
  if (!Number.isFinite(df) || df < 1) return 1.96;
  if (df >= 200) return 1.96;
  let lo = 1.95;
  let hi = 13.0;
  for (let i = 0; i < 45; i += 1) {
    const mid = (lo + hi) / 2;
    const p = studentTTwoTailedP(mid, df);
    if (p > 0.05) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function roundTo(val, digits = 2) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

function quantile(sorted, p) {
  if (!sorted.length) return null;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/* 1) الإحصاءات الوصفية الكاملة (بارامترية + لابارامترية + شكل التوزيع) */
export function computeDescriptives(values) {
  const nums = (Array.isArray(values) ? values : [])
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v));
  const n = nums.length;
  if (n === 0) {
    return {
      n: 0,
      mean: null,
      sd: null,
      sem: null,
      ci95Low: null,
      ci95High: null,
      median: null,
      q1: null,
      q3: null,
      iqr: null,
      min: null,
      max: null,
      skewness: null,
      kurtosis: null,
    };
  }

  const sorted = [...nums].sort((a, b) => a - b);
  const mean = nums.reduce((s, v) => s + v, 0) / n;
  let variance = 0;
  if (n > 1) {
    variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
  }
  const sd = n > 1 ? Math.sqrt(variance) : 0;
  const sem = n > 1 ? sd / Math.sqrt(n) : 0;
  const tCrit = n > 1 ? tCritical95(n - 1) : 0;
  const ci95Low = n > 1 ? mean - tCrit * sem : mean;
  const ci95High = n > 1 ? mean + tCrit * sem : mean;

  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 !== null && q1 !== null ? q3 - q1 : 0;

  let skewness = null;
  let kurtosis = null;
  if (n >= 3 && sd > 0) {
    const m3 = nums.reduce((s, v) => s + ((v - mean) / sd) ** 3, 0);
    skewness = (n / ((n - 1) * (n - 2))) * m3;
  }
  if (n >= 4 && sd > 0) {
    const m4 = nums.reduce((s, v) => s + ((v - mean) / sd) ** 4, 0);
    kurtosis =
      ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * m4 -
      (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  }

  return {
    n,
    mean: roundTo(mean, 2),
    sd: roundTo(sd, 2),
    sem: roundTo(sem, 2),
    ci95Low: roundTo(ci95Low, 2),
    ci95High: roundTo(ci95High, 2),
    median: roundTo(median, 2),
    q1: roundTo(q1, 2),
    q3: roundTo(q3, 2),
    iqr: roundTo(iqr, 2),
    min: roundTo(sorted[0], 2),
    max: roundTo(sorted[n - 1], 2),
    skewness: roundTo(skewness, 3),
    kurtosis: roundTo(kurtosis, 3),
  };
}

function assignAverageRanks(values) {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j += 1;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

/* 2) ارتباط بيرسون (Pearson r) وسبيرمان (Spearman rho) مع قيمة p */
export function computeCorrelation(xs, ys) {
  const pairs = [];
  const len = Math.min(xs.length, ys.length);
  for (let i = 0; i < len; i += 1) {
    const x = Number(xs[i]);
    const y = Number(ys[i]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      pairs.push([x, y]);
    }
  }
  const n = pairs.length;
  if (n < 3) {
    return {
      n,
      pearsonR: null,
      pearsonP: null,
      spearmanRho: null,
      spearmanP: null,
    };
  }

  function calcR(arrX, arrY) {
    const mx = arrX.reduce((s, v) => s + v, 0) / n;
    const my = arrY.reduce((s, v) => s + v, 0) / n;
    let num = 0;
    let denX = 0;
    let denY = 0;
    for (let i = 0; i < n; i += 1) {
      const dx = arrX[i] - mx;
      const dy = arrY[i] - my;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }
    if (denX === 0 || denY === 0) return { r: 0, p: 1 };
    const r = Math.max(-1, Math.min(1, num / Math.sqrt(denX * denY)));
    if (Math.abs(r) >= 0.999999) return { r, p: 0 };
    const tStat = r * Math.sqrt((n - 2) / (1 - r * r));
    const p = studentTTwoTailedP(tStat, n - 2);
    return { r, p };
  }

  const rawX = pairs.map((p) => p[0]);
  const rawY = pairs.map((p) => p[1]);
  const pearson = calcR(rawX, rawY);
  const spearman = calcR(assignAverageRanks(rawX), assignAverageRanks(rawY));

  return {
    n,
    pearsonR: roundTo(pearson.r, 3),
    pearsonP: roundTo(pearson.p, 4),
    spearmanRho: roundTo(spearman.r, 3),
    spearmanP: roundTo(spearman.p, 4),
  };
}

/* 3) تحليل التباين الأحادي (One-Way ANOVA) مع حجم الأثر Eta-Squared (η²) */
export function computeOneWayAnova(groupsMap) {
  const groups = Object.values(groupsMap)
    .map((arr) => arr.map(Number).filter(Number.isFinite))
    .filter((arr) => arr.length > 0);

  const k = groups.length;
  const allValues = groups.flat();
  const N = allValues.length;
  if (k < 2 || N <= k) {
    return {
      k,
      N,
      fStat: null,
      dfBetween: k > 0 ? k - 1 : 0,
      dfWithin: Math.max(0, N - k),
      pValue: null,
      etaSquared: null,
    };
  }

  const grandMean = allValues.reduce((s, v) => s + v, 0) / N;
  let ssBetween = 0;
  let ssWithin = 0;

  for (const g of groups) {
    const gMean = g.reduce((s, v) => s + v, 0) / g.length;
    ssBetween += g.length * (gMean - grandMean) ** 2;
    for (const v of g) {
      ssWithin += (v - gMean) ** 2;
    }
  }

  const dfBetween = k - 1;
  const dfWithin = N - k;
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const ssTotal = ssBetween + ssWithin;
  const fStat = msWithin > 0 ? msBetween / msWithin : null;
  const pValue = fStat !== null ? fDistUpperP(fStat, dfBetween, dfWithin) : null;
  const etaSquared = ssTotal > 0 ? ssBetween / ssTotal : 0;

  return {
    k,
    N,
    fStat: roundTo(fStat, 3),
    dfBetween,
    dfWithin,
    pValue: roundTo(pValue, 4),
    etaSquared: roundTo(etaSquared, 3),
  };
}

/* 4) اختبار كروسكال–واليس اللابارامتري (Kruskal–Wallis H) مع تصحيح التساوي وحجم الأثر ε² */
export function computeKruskalWallis(groupsMap) {
  const groups = Object.values(groupsMap)
    .map((arr) => arr.map(Number).filter(Number.isFinite))
    .filter((arr) => arr.length > 0);

  const k = groups.length;
  const flat = [];
  groups.forEach((arr, gIdx) => {
    arr.forEach((v) => flat.push({ v, gIdx }));
  });
  const N = flat.length;
  if (k < 2 || N < 3) {
    return { k, N, hStat: null, df: Math.max(0, k - 1), pValue: null, epsilonSquared: null };
  }

  const ranks = assignAverageRanks(flat.map((item) => item.v));
  const rankSums = new Array(k).fill(0);
  const groupSizes = groups.map((g) => g.length);
  flat.forEach((item, idx) => {
    rankSums[item.gIdx] += ranks[idx];
  });

  let sumTerm = 0;
  for (let i = 0; i < k; i += 1) {
    sumTerm += (rankSums[i] ** 2) / groupSizes[i];
  }
  let H = (12 / (N * (N + 1))) * sumTerm - 3 * (N + 1);

  /* تصحيح القيم المتساوية (Tie correction) */
  const counts = new Map();
  for (const item of flat) {
    counts.set(item.v, (counts.get(item.v) || 0) + 1);
  }
  let tieSum = 0;
  for (const t of counts.values()) {
    if (t > 1) tieSum += t ** 3 - t;
  }
  const denom = 1 - tieSum / (N ** 3 - N);
  if (denom > 0) H /= denom;
  if (H < 0) H = 0;

  const df = k - 1;
  const pValue = chiSquareUpperP(H, df);
  const epsilonSquared = N > k ? Math.max(0, (H - k + 1) / (N - k)) : 0;

  return {
    k,
    N,
    hStat: roundTo(H, 3),
    df,
    pValue: roundTo(pValue, 4),
    epsilonSquared: roundTo(epsilonSquared, 3),
  };
}

export function formatPValueApa(p) {
  if (p === null || p === undefined || !Number.isFinite(p)) return '—';
  if (p < 0.001) return '< .001';
  return `= ${p.toFixed(3).replace(/^0/, '')}`;
}
