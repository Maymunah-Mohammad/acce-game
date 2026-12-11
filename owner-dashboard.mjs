/**
 * لوحة المدير والبحث العلمي (محصورة بصاحب الحساب wr.maymunah@gmail.com فقط)
 * تضم:
 * 1) إحصاءات اللاعبين والمشتركين وتقييمات كل نشرة بريدية + الملاحظات النوعية.
 * 2) الإحصاءات العلمية والبحثية (APA 7th / HCI / ACM ASSETS):
 *    - Descriptive (M, SD, SEM, 95% CI, Mdn, Q1, Q3, IQR, Skewness, Kurtosis)
 *    - Psychometric Difficulty Index (p-value) & Time-per-Item per WCAG 2.2 Topic
 *    - Inferential (One-Way ANOVA F, η² + Kruskal–Wallis H, ε²)
 *    - Correlations (Pearson r & Spearman ρ: Speed–Accuracy & Engagement–Accuracy)
 *    - Anonymized Research CSV (IRB/PDPL-safe) + APA Summary + LaTeX Booktabs Table
 */

import {
  computeDescriptives,
  computeCorrelation,
  computeOneWayAnova,
  computeKruskalWallis,
  formatPValueApa,
} from './research-stats.mjs';

export const RESEARCH_TOPICS = [
  { id: 'navigation-predictability', ar: 'التنقل وقابلية التنبؤ', en: 'Navigation & Predictability', count: 9 },
  { id: 'interactive-focus', ar: 'التركيز التفاعلي', en: 'Interactive Focus', count: 7 },
  { id: 'forms-friction', ar: 'النماذج وتقليل العوائق', en: 'Forms & Friction', count: 6 },
  { id: 'color-appearance', ar: 'الألوان والمظهر', en: 'Color & Appearance', count: 6 },
  { id: 'typography-reading', ar: 'الطباعة والقراءة', en: 'Typography & Reading', count: 6 },
  { id: 'animation-motion', ar: 'الحركة والرسوم المتحركة', en: 'Animation & Motion', count: 6 },
  { id: 'layout-structure', ar: 'التخطيط والبنية', en: 'Layout & Structure', count: 6 },
  { id: 'media-images', ar: 'الوسائط والصور', en: 'Media & Images', count: 6 },
  { id: 'input-gestures', ar: 'الإدخال والإيماءات', en: 'Input & Gestures', count: 6 },
  { id: 'touch-targets', ar: 'اللمس وأحجام الأهداف', en: 'Touch & Targets', count: 6 },
  { id: 'arabic-rtl', ar: 'الوصولية العربية والـ RTL', en: 'Arabic & RTL Accessibility', count: 6 },
  { id: 'ux-writing', ar: 'كتابة تجربة المستخدم (UX Writing)', en: 'UX Writing & Microcopy', count: 20 },
  { id: 'ai-chatbots', ar: 'واجهات الذكاء الاصطناعي والمحادثات', en: 'AI & Chatbots Accessibility', count: 6 },
  { id: 'cognitive-adhd', ar: 'الوصولية المعرفية وتخفيف التشتّت', en: 'Cognitive & ADHD-Friendly UX', count: 6 },
  { id: 'dark-mode-contrast', ar: 'الوضع الداكن والتباين العالي', en: 'Dark Mode & High Contrast', count: 6 },
  { id: 'ecommerce-checkout', ar: 'التجارة الإلكترونية والدفع', en: 'E-Commerce & Checkout A11y', count: 6 },
  { id: 'dataviz-dashboards', ar: 'البيانات ولوحات التحكم', en: 'Data Viz & Dashboards A11y', count: 6 },
  { id: 'mobile-app-a11y', ar: 'الوصولية في تطبيقات الجوال', en: 'Mobile App Accessibility', count: 6 },
];

const TOPIC_BY_ID = Object.fromEntries(RESEARCH_TOPICS.map((t) => [t.id, t]));
const TOPIC_BY_AR = Object.fromEntries(RESEARCH_TOPICS.map((t) => [t.ar, t]));

function resolveTopicMeta(row) {
  const tid = String(row.topic_id || '').trim();
  if (tid && TOPIC_BY_ID[tid]) return TOPIC_BY_ID[tid];
  const ar = String(row.topic || '').trim();
  if (ar && TOPIC_BY_AR[ar]) return TOPIC_BY_AR[ar];
  return null;
}

function getRowDurationSec(row) {
  const ms = Number(row.duration_ms || 0);
  if (ms > 0) return Number((ms / 1000).toFixed(2));
  return Math.max(0.05, Number(row.duration_seconds || 60));
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildOwnerAnalyticsPayload(db, { ownerEmails = new Set() } = {}) {
  const users = db
    .prepare(
      `SELECT id, provider, name, email, avatar_url, created_at, newsletter_opt_in, newsletter_updated_at
       FROM users
       ORDER BY datetime(created_at) DESC`
    )
    .all();

  const scores = db
    .prepare(
      `SELECT id, user_id, name, topic_id, topic, accuracy, errors, duration_seconds, duration_ms, score, created_at
       FROM scores
       ORDER BY datetime(created_at) ASC`
    )
    .all();

  const activities = db
    .prepare('SELECT user_id, activity_type, item_id, created_at FROM user_activity')
    .all();

  const ratings = db
    .prepare(
      `SELECT id, issue_key, rating, note, created_at
       FROM newsletter_ratings
       ORDER BY datetime(created_at) DESC`
    )
    .all();

  /* 1) مؤشرات العيّنة والمشاركين */
  const usersById = new Map(users.map((u) => [u.id, u]));
  const googleUsers = users.filter((u) => u.provider === 'google').length;
  const linkedinUsers = users.filter((u) => u.provider === 'linkedin').length;

  const activePlayerKeys = new Set();
  const playerTopicsMap = new Map();
  const playerAccListMap = new Map();
  const playerDurListMap = new Map();

  for (const s of scores) {
    const pKey = s.user_id ? `u:${s.user_id}` : `g:${s.name}`;
    activePlayerKeys.add(pKey);
    const meta = resolveTopicMeta(s);
    const tKey = meta ? meta.id : s.topic_id || s.topic;
    if (!playerTopicsMap.has(pKey)) playerTopicsMap.set(pKey, new Set());
    playerTopicsMap.get(pKey).add(tKey);
    if (!playerAccListMap.has(pKey)) playerAccListMap.set(pKey, []);
    playerAccListMap.get(pKey).push(Number(s.accuracy || 0));
    if (!playerDurListMap.has(pKey)) playerDurListMap.set(pKey, []);
    playerDurListMap.get(pKey).push(getRowDurationSec(s));
  }

  const topicsCompletedCounts = [...playerTopicsMap.values()].map((set) => set.size);
  const fullCompletionPlayers = topicsCompletedCounts.filter((c) => c >= RESEARCH_TOPICS.length).length;
  const articlesReadTotal = activities.filter((a) => a.activity_type === 'article').length;
  const eventsPlayedTotal = activities.filter((a) => a.activity_type === 'event').length;

  /* 2) إحصاءات المشتركين في النشرة (أرقام إجمالية فقط دون عرض الإيميلات حمايةً للخصوصية) + تقييمات كل عدد */
  const optedInUsers = users.filter((u) => Number(u.newsletter_opt_in) === 1 && u.email);
  const subscribersCount = optedInUsers.length;
  const subscribersByProvider = {
    google: optedInUsers.filter((u) => u.provider === 'google').length,
    linkedin: optedInUsers.filter((u) => u.provider === 'linkedin').length,
  };

  const issuesMap = new Map();
  for (const r of ratings) {
    const key = r.issue_key || 'unknown';
    if (!issuesMap.has(key)) {
      issuesMap.set(key, {
        issueKey: key,
        great: 0,
        good: 0,
        needs_improvement: 0,
        total: 0,
        satisfactionPct: 0,
        notes: [],
      });
    }
    const bucket = issuesMap.get(key);
    if (r.rating in bucket) bucket[r.rating] += 1;
    bucket.total += 1;
    if (r.note && r.note.trim()) {
      bucket.notes.push({
        rating: r.rating,
        note: r.note.trim(),
        createdAt: r.created_at,
      });
    }
  }

  const newsletterIssues = [...issuesMap.values()]
    .map((iss) => ({
      ...iss,
      satisfactionPct:
        iss.total > 0 ? Math.round(((iss.great + iss.good * 0.5) / iss.total) * 100) : 0,
    }))
    .sort((a, b) => b.issueKey.localeCompare(a.issueKey));

  /* 3) الإحصاءات العلمية والبحثية (Descriptive + Psychometrics + Inferential) */
  const allAccuracies = [];
  const allDurationsSec = [];
  const allSecPerChallenge = [];
  const allErrors = [];

  const accByTopic = {};
  const secPerItemByTopic = {};
  const topicRowsMap = new Map(RESEARCH_TOPICS.map((t) => [t.id, []]));

  for (const s of scores) {
    const meta = resolveTopicMeta(s);
    const acc = Number(s.accuracy || 0);
    const durSec = getRowDurationSec(s);
    const err = Number(s.errors || 0);
    const count = meta ? meta.count : 5;
    const secPerItem = Number((durSec / Math.max(1, count)).toFixed(3));

    allAccuracies.push(acc);
    allDurationsSec.push(durSec);
    allSecPerChallenge.push(secPerItem);
    allErrors.push(err);

    if (meta) {
      topicRowsMap.get(meta.id).push({ ...s, durSec, secPerItem });
      if (!accByTopic[meta.id]) accByTopic[meta.id] = [];
      if (!secPerItemByTopic[meta.id]) secPerItemByTopic[meta.id] = [];
      accByTopic[meta.id].push(acc);
      secPerItemByTopic[meta.id].push(secPerItem);
    }
  }

  const overallAccuracy = computeDescriptives(allAccuracies);
  const overallDurationSec = computeDescriptives(allDurationsSec);
  const overallSecPerChallenge = computeDescriptives(allSecPerChallenge);
  const overallErrors = computeDescriptives(allErrors);

  const accuracyHistogram = [
    { label: 'أقل من 50%', count: allAccuracies.filter((a) => a < 50).length },
    { label: '50% – 69%', count: allAccuracies.filter((a) => a >= 50 && a < 70).length },
    { label: '70% – 84%', count: allAccuracies.filter((a) => a >= 70 && a < 85).length },
    { label: '85% – 99%', count: allAccuracies.filter((a) => a >= 85 && a < 100).length },
    { label: '100% (إتقان تام)', count: allAccuracies.filter((a) => a === 100).length },
  ];

  const speedAccuracyCorr = computeCorrelation(allSecPerChallenge, allAccuracies);

  const playerEngagementX = [];
  const playerAvgAccY = [];
  for (const [pKey, topicSet] of playerTopicsMap.entries()) {
    const accs = playerAccListMap.get(pKey) || [];
    if (accs.length > 0) {
      playerEngagementX.push(topicSet.size);
      playerAvgAccY.push(accs.reduce((a, b) => a + b, 0) / accs.length);
    }
  }
  const engagementAccuracyCorr = computeCorrelation(playerEngagementX, playerAvgAccY);

  const anovaAccuracyAcrossTopics = computeOneWayAnova(accByTopic);
  const kruskalAccuracyAcrossTopics = computeKruskalWallis(accByTopic);
  const anovaTimeAcrossTopics = computeOneWayAnova(secPerItemByTopic);
  const kruskalTimeAcrossTopics = computeKruskalWallis(secPerItemByTopic);

  const perTopic = RESEARCH_TOPICS.map((t) => {
    const rows = topicRowsMap.get(t.id) || [];
    const uniquePlayers = new Set(rows.map((r) => (r.user_id ? `u:${r.user_id}` : `g:${r.name}`))).size;
    const accStats = computeDescriptives(rows.map((r) => Number(r.accuracy || 0)));
    const durStats = computeDescriptives(rows.map((r) => r.durSec));
    const spiStats = computeDescriptives(rows.map((r) => r.secPerItem));
    const errStats = computeDescriptives(rows.map((r) => Number(r.errors || 0)));
    const difficultyIndex =
      accStats.mean !== null ? Number((accStats.mean / 100).toFixed(3)) : null;

    let difficultyClass = 'غير مقاس بعد';
    if (difficultyIndex !== null) {
      if (difficultyIndex >= 0.8) difficultyClass = 'سهل (p ≥ .80)';
      else if (difficultyIndex >= 0.5) difficultyClass = 'متوسط (.50 ≤ p < .80)';
      else difficultyClass = 'صعب (p < .50)';
    }

    return {
      id: t.id,
      ar: t.ar,
      en: t.en,
      challengeCount: t.count,
      attempts: rows.length,
      uniquePlayers,
      difficultyIndex,
      difficultyClass,
      accuracy: accStats,
      durationSec: durStats,
      secPerChallenge: spiStats,
      errors: errStats,
    };
  });

  /* نص APA 7th جاهز للنسخ داخل الورقة العلمية + جدول LaTeX */
  const testedTopics = perTopic.filter((t) => t.attempts > 0);
  const hardestTopic =
    testedTopics.length > 0
      ? [...testedTopics].sort((a, b) => (a.accuracy.mean ?? 101) - (b.accuracy.mean ?? 101))[0]
      : null;
  const easiestTopic =
    testedTopics.length > 0
      ? [...testedTopics].sort((a, b) => (b.accuracy.mean ?? -1) - (a.accuracy.mean ?? -1))[0]
      : null;

  const apaSummaryEn =
    scores.length > 0
      ? `A total of N = ${activePlayerKeys.size} participants (${users.length} registered accounts) completed n = ${scores.length} WCAG 2.2 topic sessions across ${testedTopics.length} accessibility categories. Overall accuracy was M = ${overallAccuracy.mean}% (SD = ${overallAccuracy.sd}%, 95% CI [${overallAccuracy.ci95Low}%, ${overallAccuracy.ci95High}%]; Mdn = ${overallAccuracy.median}%, IQR = ${overallAccuracy.iqr}%), with a mean response time of M = ${overallSecPerChallenge.mean} s/item (SD = ${overallSecPerChallenge.sd} s; Mdn = ${overallSecPerChallenge.median} s, IQR = ${overallSecPerChallenge.iqr} s).` +
        (anovaAccuracyAcrossTopics.fStat !== null
          ? ` Across WCAG categories, one-way ANOVA yielded F(${anovaAccuracyAcrossTopics.dfBetween}, ${anovaAccuracyAcrossTopics.dfWithin}) = ${anovaAccuracyAcrossTopics.fStat}, p ${formatPValueApa(anovaAccuracyAcrossTopics.pValue)}, η² = ${anovaAccuracyAcrossTopics.etaSquared} (Kruskal–Wallis H(${kruskalAccuracyAcrossTopics.df}) = ${kruskalAccuracyAcrossTopics.hStat}, p ${formatPValueApa(kruskalAccuracyAcrossTopics.pValue)}, ε² = ${kruskalAccuracyAcrossTopics.epsilonSquared}).`
          : '') +
        (speedAccuracyCorr.pearsonR !== null
          ? ` Speed–accuracy correlation was r = ${speedAccuracyCorr.pearsonR} (p ${formatPValueApa(speedAccuracyCorr.pearsonP)}; Spearman ρ = ${speedAccuracyCorr.spearmanRho}, p ${formatPValueApa(speedAccuracyCorr.spearmanP)}).`
          : '') +
        (hardestTopic && easiestTopic && hardestTopic.id !== easiestTopic.id
          ? ` Participants achieved the highest accuracy on ${easiestTopic.en} (M = ${easiestTopic.accuracy.mean}%, p = ${easiestTopic.difficultyIndex}) and the lowest on ${hardestTopic.en} (M = ${hardestTopic.accuracy.mean}%, p = ${hardestTopic.difficultyIndex}).`
          : '')
      : 'لا توجد محاولات كافية بعد لتوليد فقرة APA — ستتحدّث تلقائياً فور إكمال المشاركين لأول التحديات.';

  const latexRows = perTopic
    .map(
      (t) =>
        `${t.en.replace(/&/g, '\\&')} & ${t.challengeCount} & ${t.attempts} & ${t.accuracy.mean ?? '--'} & ${t.accuracy.sd ?? '--'} & ${t.accuracy.median ?? '--'} (${t.accuracy.iqr ?? '--'}) & ${t.difficultyIndex ?? '--'} & ${t.secPerChallenge.mean ?? '--'} \\\\`
    )
    .join('\n');

  const latexTable = `\\begin{table}[htbp]
\\centering
\\caption{Descriptive Statistics and Psychometric Difficulty by WCAG 2.2 Topic (N = ${activePlayerKeys.size}, n = ${scores.length})}
\\label{tab:wcag-topic-stats}
\\begin{tabular}{lccccccc}
\\toprule
WCAG 2.2 Topic & Items & $n$ & $M$ (\\%) & $SD$ & $Mdn$ ($IQR$) & Diff. ($p$) & Time/Item (s) \\\\
\\midrule
${latexRows}
\\bottomrule
\\end{tabular}
\\end{table}`;

  /* جدول اللاعبين للمدير (بدون عرض البريد الإلكتروني التزاماً بخصوصية البيانات PDPL) */
  const playersTable = users.map((u, idx) => {
    const pKey = `u:${u.id}`;
    const accs = playerAccListMap.get(pKey) || [];
    const durs = playerDurListMap.get(pKey) || [];
    const topicsDone = playerTopicsMap.has(pKey) ? playerTopicsMap.get(pKey).size : 0;
    const emailNorm = String(u.email || '').trim().toLowerCase();
    const isOwner = Boolean(emailNorm && ownerEmails instanceof Set && ownerEmails.has(emailNorm));
    return {
      userId: Number(u.id),
      isOwner,
      participantCode: `P${String(users.length - idx).padStart(3, '0')}`,
      name: u.name,
      provider: u.provider,
      topicsCompleted: topicsDone,
      attempts: accs.length,
      avgAccuracy:
        accs.length > 0 ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null,
      avgDurationSec:
        durs.length > 0
          ? Number((durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(2))
          : null,
      newsletterOptIn: Boolean(u.newsletter_opt_in),
      createdAt: u.created_at,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    cohort: {
      registeredUsers: users.length,
      activePlayers: activePlayerKeys.size,
      totalAttempts: scores.length,
      googleUsers,
      linkedinUsers,
      avgTopicsPerPlayer:
        topicsCompletedCounts.length > 0
          ? Number(
              (
                topicsCompletedCounts.reduce((a, b) => a + b, 0) / topicsCompletedCounts.length
              ).toFixed(2)
            )
          : 0,
      fullCompletionPlayers,
      articlesReadTotal,
      eventsPlayedTotal,
    },
    newsletter: {
      subscribersCount,
      subscribersByProvider,
      optInRatePct:
        users.length > 0 ? Math.round((subscribersCount / users.length) * 100) : 0,
      totalRatings: ratings.length,
      issues: newsletterIssues,
    },
    research: {
      overallAccuracy,
      overallDurationSec,
      overallSecPerChallenge,
      overallErrors,
      accuracyHistogram,
      speedAccuracyCorr,
      engagementAccuracyCorr,
      anovaAccuracyAcrossTopics,
      kruskalAccuracyAcrossTopics,
      anovaTimeAcrossTopics,
      kruskalTimeAcrossTopics,
      perTopic,
      apaSummaryEn,
      latexTable,
    },
    playersTable,
  };
}

/* تصدير بيانات البحث العلمي مجهولة الهوية (IRB / PDPL Compliant CSV لـ SPSS / R / Python) */
export function buildAnonymizedResearchCsv(db) {
  const users = db.prepare('SELECT id, provider FROM users ORDER BY id ASC').all();
  const providerById = new Map(users.map((u) => [u.id, u.provider]));
  const anonIdMap = new Map();
  let counter = 0;

  function getAnonId(row) {
    const key = row.user_id ? `u:${row.user_id}` : `g:${row.name}`;
    if (!anonIdMap.has(key)) {
      counter += 1;
      anonIdMap.set(key, `P${String(counter).padStart(3, '0')}`);
    }
    return anonIdMap.get(key);
  }

  const scores = db
    .prepare(
      `SELECT id, user_id, name, topic_id, topic, accuracy, errors, duration_seconds, duration_ms, score, created_at
       FROM scores
       ORDER BY datetime(created_at) ASC`
    )
    .all();

  const header = [
    'attempt_id',
    'participant_id',
    'auth_provider',
    'topic_id',
    'topic_en',
    'topic_ar',
    'topic_item_count',
    'accuracy_pct',
    'errors',
    'duration_ms',
    'duration_sec',
    'sec_per_item',
    'score',
    'completed_at_utc',
  ];

  const lines = [header.join(',')];
  for (const row of scores) {
    const meta = resolveTopicMeta(row);
    const durSec = getRowDurationSec(row);
    const durMs = Number(row.duration_ms || 0) || Math.round(durSec * 1000);
    const itemCount = meta ? meta.count : 5;
    const secPerItem = Number((durSec / Math.max(1, itemCount)).toFixed(3));
    lines.push(
      [
        row.id,
        getAnonId(row),
        row.user_id ? providerById.get(row.user_id) || 'oauth' : 'guest',
        meta ? meta.id : row.topic_id || '',
        meta ? meta.en : '',
        meta ? meta.ar : row.topic || '',
        itemCount,
        Number(row.accuracy || 0),
        Number(row.errors || 0),
        durMs,
        durSec,
        secPerItem,
        Number(row.score || 0),
        row.created_at || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return `\uFEFF${lines.join('\n')}\n`;
}

export function buildTopicsSummaryCsv(db) {
  const payload = buildOwnerAnalyticsPayload(db);
  const header = [
    'topic_id',
    'topic_en',
    'topic_ar',
    'items',
    'attempts_n',
    'unique_players',
    'acc_mean_pct',
    'acc_sd',
    'acc_sem',
    'acc_ci95_low',
    'acc_ci95_high',
    'acc_median',
    'acc_q1',
    'acc_q3',
    'acc_iqr',
    'acc_skewness',
    'acc_kurtosis',
    'difficulty_index_p',
    'sec_per_item_mean',
    'sec_per_item_sd',
    'sec_per_item_median',
    'sec_per_item_iqr',
    'errors_mean',
  ];
  const lines = [header.join(',')];
  for (const t of payload.research.perTopic) {
    lines.push(
      [
        t.id,
        t.en,
        t.ar,
        t.challengeCount,
        t.attempts,
        t.uniquePlayers,
        t.accuracy.mean ?? '',
        t.accuracy.sd ?? '',
        t.accuracy.sem ?? '',
        t.accuracy.ci95Low ?? '',
        t.accuracy.ci95High ?? '',
        t.accuracy.median ?? '',
        t.accuracy.q1 ?? '',
        t.accuracy.q3 ?? '',
        t.accuracy.iqr ?? '',
        t.accuracy.skewness ?? '',
        t.accuracy.kurtosis ?? '',
        t.difficultyIndex ?? '',
        t.secPerChallenge.mean ?? '',
        t.secPerChallenge.sd ?? '',
        t.secPerChallenge.median ?? '',
        t.secPerChallenge.iqr ?? '',
        t.errors.mean ?? '',
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return `\uFEFF${lines.join('\n')}\n`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* واجهة لوحة المدير والبحث العلمي الكاملة (/owner) */
export function buildOwnerDashboardHtml({ user }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>لوحة المدير — تحدّي الوصولية</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #FAF8FF;
      --surface: #FFFFFF;
      --ink-900: #1F1638;
      --ink-700: #3E355A;
      --ink-500: #62587D;
      --purple: #6D28D9;
      --purple-soft: #F3EEFF;
      --purple-border: #DDD6FE;
      --sky: #0E8A9E;
      --sky-soft: #E6F7FA;
      --sky-border: #B5E8F0;
      --peach-soft: #FFF4EB;
      --peach-border: #FDBA74;
      --peach-ink: #9A3412;
      --yellow-soft: #FEFCE8;
      --pink-soft: #FDF2F8;
      --pink-ink: #BE185D;
      --border: #E8E2F6;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      color: var(--ink-900);
      line-height: 1.65;
    }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 24px 18px 64px; }
    .topbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 14px; padding: 20px 24px; border-radius: 20px;
      background: linear-gradient(135deg, #6D28D9 0%, #9333EA 55%, #0E8A9E 100%);
      color: #FFF; margin-bottom: 22px;
    }
    .topbar h1 { margin: 0 0 4px; font-size: 1.45rem; }
    .topbar p { margin: 0; font-size: 0.92rem; color: #F5F0FF; }
    .topbar-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; gap: 6px; min-height: 42px;
      padding: 8px 16px; border-radius: 11px; font-family: inherit;
      font-size: 0.88rem; font-weight: 700; text-decoration: none; cursor: pointer;
      border: 1.5px solid transparent;
    }
    .btn-white { background: #FFF; color: #5B21B6; }
    .btn-ghost { background: rgba(255,255,255,0.16); color: #FFF; border-color: rgba(255,255,255,0.35); }
    .btn-primary { background: var(--purple); color: #FFF; }
    .btn-sky { background: var(--sky); color: #FFF; }
    .btn-secondary { background: #FFF; color: var(--ink-900); border-color: var(--purple-border); }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
    .tab-btn {
      min-height: 44px; padding: 8px 18px; border-radius: 12px;
      border: 1.5px solid var(--purple-border); background: #FFF; color: var(--ink-700);
      font-family: inherit; font-weight: 700; font-size: 0.92rem; cursor: pointer;
    }
    .tab-btn.is-active { background: var(--purple); color: #FFF; border-color: var(--purple); }
    .kpi-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 14px; margin-bottom: 20px;
    }
    .kpi {
      background: var(--surface); border: 1.5px solid var(--border);
      border-radius: 16px; padding: 16px 18px;
    }
    .kpi-label { font-size: 0.82rem; color: var(--ink-500); font-weight: 600; display: block; }
    .kpi-val { font-size: 1.65rem; font-weight: 700; color: var(--ink-900); margin: 4px 0 2px; display: block; }
    .kpi-sub { font-size: 0.8rem; color: var(--sky); font-weight: 600; }
    .card {
      background: var(--surface); border: 1.5px solid var(--border);
      border-radius: 18px; padding: 20px 22px; margin-bottom: 18px;
    }
    .card-head {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 10px; margin-bottom: 14px;
    }
    .card h2 { margin: 0; font-size: 1.15rem; }
    .card-sub { margin: 2px 0 0; font-size: 0.88rem; color: var(--ink-500); }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th, td { padding: 10px 12px; border-bottom: 1px solid var(--border); text-align: right; white-space: nowrap; }
    th { background: var(--purple-soft); color: #4C1D95; font-weight: 700; }
    td.num, th.num { direction: ltr; text-align: center; font-variant-numeric: tabular-nums; }
    .pill {
      display: inline-block; padding: 3px 10px; border-radius: 999px;
      font-size: 0.78rem; font-weight: 700;
    }
    .pill-sky { background: var(--sky-soft); color: #0B5563; border: 1px solid var(--sky-border); }
    .pill-purple { background: var(--purple-soft); color: #4C1D95; border: 1px solid var(--purple-border); }
    .pill-peach { background: var(--peach-soft); color: var(--peach-ink); border: 1px solid var(--peach-border); }
    .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
    .stat-box {
      padding: 14px 16px; border-radius: 14px; background: #FAF8FF;
      border: 1px solid var(--purple-border);
    }
    .stat-box h3 { margin: 0 0 8px; font-size: 0.98rem; color: #4C1D95; }
    .stat-line { display: flex; justify-content: space-between; gap: 10px; font-size: 0.87rem; padding: 3px 0; border-bottom: 1px dashed #EAE4F7; }
    .stat-line:last-child { border-bottom: none; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; direction: ltr; unicode-bidi: isolate; }
    .code-box {
      background: #1F1638; color: #F5F0FF; padding: 14px 16px; border-radius: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem;
      direction: ltr; text-align: left; overflow-x: auto; white-space: pre-wrap; margin: 8px 0 0;
    }
    .hist-row { display: flex; align-items: center; gap: 10px; margin: 7px 0; font-size: 0.86rem; }
    .hist-label { width: 125px; flex-shrink: 0; font-weight: 600; }
    .hist-bar-bg { flex: 1; height: 14px; background: var(--purple-soft); border-radius: 999px; overflow: hidden; }
    .hist-bar-fill { height: 100%; background: linear-gradient(90deg, var(--purple), var(--sky)); border-radius: 999px; }
    .note-item { padding: 10px 12px; border-radius: 10px; background: var(--yellow-soft); border-right: 3px solid var(--purple); margin-top: 8px; font-size: 0.88rem; }
    .panel[hidden] { display: none; }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div>
        <h1>لوحة المدير — تحدّي الوصولية</h1>
      </div>
      <div class="topbar-actions">
        <a href="/api/newsletter/preview" class="btn btn-white">معاينة وتخصيص النشرة</a>
        <a href="/api/owner/export/research.csv" class="btn btn-ghost">تصدير البيانات CSV (مجهولة الهوية)</a>
        <a href="/#profile" class="btn btn-ghost">العودة للموقع ←</a>
      </div>
    </header>

    <nav class="tabs" role="tablist" aria-label="أقسام لوحة المدير">
      <button type="button" class="tab-btn is-active" data-tab="research" role="tab" aria-selected="true">التحليلات والإحصاءات المتقدمة</button>
      <button type="button" class="tab-btn" data-tab="newsletter" role="tab" aria-selected="false">النشرة البريدية والتقييمات والمشتركين</button>
      <button type="button" class="tab-btn" data-tab="players" role="tab" aria-selected="false">سجل اللاعبين</button>
    </nav>

    <div id="loading-box" class="card">جارٍ تحميل البيانات وحساب الإحصاءات…</div>

    <main id="owner-content" hidden>
      <!-- 1) تبويب البحث العلمي -->
      <section id="panel-research" class="panel" role="tabpanel"></section>
      <!-- 2) تبويب النشرة والتقييمات والمشتركين -->
      <section id="panel-newsletter" class="panel" role="tabpanel" hidden></section>
      <!-- 3) تبويب اللاعبين -->
      <section id="panel-players" class="panel" role="tabpanel" hidden></section>
    </main>
  </div>

  <script>
    (async function(){
      function esc(s){ return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
      function fmt(v, suffix){ return (v === null || v === undefined) ? '—' : (String(v) + (suffix || '')); }
      function fmtP(p){ if (p === null || p === undefined) return '—'; return p < 0.001 ? '< .001' : ('= ' + Number(p).toFixed(3).replace(/^0/,'')); }

      var res = await fetch('/api/owner/analytics', { cache: 'no-store' });
      var loading = document.getElementById('loading-box');
      if (!res.ok) {
        loading.textContent = 'تعذّر تحميل بيانات لوحة المدير (تحقّقي من تسجيل الدخول بحساب المدير).';
        return;
      }
      var d = await res.json();
      loading.hidden = true;
      document.getElementById('owner-content').hidden = false;

      var c = d.cohort;
      var r = d.research;
      var nl = d.newsletter;

      /* --- تبويب البحث العلمي --- */
      var maxHist = Math.max(1, ...r.accuracyHistogram.map(function(h){ return h.count; }));
      var histHtml = r.accuracyHistogram.map(function(h){
        var pct = Math.round((h.count / maxHist) * 100);
        return '<div class="hist-row"><span class="hist-label">' + esc(h.label) + '</span>' +
          '<div class="hist-bar-bg"><div class="hist-bar-fill" style="width:' + pct + '%"></div></div>' +
          '<strong class="mono">' + h.count + '</strong></div>';
      }).join('');

      var topicRowsHtml = r.perTopic.map(function(t){
        var pillClass = t.difficultyIndex === null ? 'pill-purple' : (t.difficultyIndex >= 0.8 ? 'pill-sky' : (t.difficultyIndex >= 0.5 ? 'pill-purple' : 'pill-peach'));
        return '<tr>' +
          '<td><strong>' + esc(t.ar) + '</strong><br><span style="font-size:0.78rem;color:#62587D">' + esc(t.en) + '</span></td>' +
          '<td class="num">' + t.challengeCount + '</td>' +
          '<td class="num">' + t.attempts + ' (' + t.uniquePlayers + ')</td>' +
          '<td class="num">' + fmt(t.accuracy.mean, '%') + ' ± ' + fmt(t.accuracy.sd) + '</td>' +
          '<td class="num">[' + fmt(t.accuracy.ci95Low) + ', ' + fmt(t.accuracy.ci95High) + ']</td>' +
          '<td class="num">' + fmt(t.accuracy.median, '%') + ' (' + fmt(t.accuracy.iqr) + ')</td>' +
          '<td><span class="pill ' + pillClass + '">' + esc(t.difficultyClass) + '</span></td>' +
          '<td class="num">' + fmt(t.secPerChallenge.mean, 's') + ' ± ' + fmt(t.secPerChallenge.sd) + '</td>' +
          '<td class="num">' + fmt(t.secPerChallenge.median, 's') + ' (' + fmt(t.secPerChallenge.iqr) + ')</td>' +
          '<td class="num">' + fmt(t.errors.mean) + '</td>' +
        '</tr>';
      }).join('');

      document.getElementById('panel-research').innerHTML =
        '<div class="kpi-grid">' +
          '<div class="kpi"><span class="kpi-label">إجمالي المشاركين النشطين (N)</span><strong class="kpi-val">' + c.activePlayers + '</strong><span class="kpi-sub">من أصل ' + c.registeredUsers + ' حساب موثّق</span></div>' +
          '<div class="kpi"><span class="kpi-label">إجمالي جلسات المحاور (n)</span><strong class="kpi-val">' + c.totalAttempts + '</strong><span class="kpi-sub">متوسط ' + c.avgTopicsPerPlayer + ' محور/مشارك</span></div>' +
          '<div class="kpi"><span class="kpi-label">متوسط الدقة العام (M ± SD)</span><strong class="kpi-val">' + fmt(r.overallAccuracy.mean, '%') + '</strong><span class="kpi-sub">SD = ' + fmt(r.overallAccuracy.sd) + ' | Mdn = ' + fmt(r.overallAccuracy.median, '%') + '</span></div>' +
          '<div class="kpi"><span class="kpi-label">متوسط زمن القرار لكل تحدّي</span><strong class="kpi-val">' + fmt(r.overallSecPerChallenge.mean, ' ث') + '</strong><span class="kpi-sub">Mdn = ' + fmt(r.overallSecPerChallenge.median, ' ث') + ' | IQR = ' + fmt(r.overallSecPerChallenge.iqr) + '</span></div>' +
          '<div class="kpi"><span class="kpi-label">المشتركون في النشرة</span><strong class="kpi-val">' + nl.subscribersCount + '</strong><span class="kpi-sub">نسبة الاشتراك ' + nl.optInRatePct + '%</span></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h2>الاختبارات الإحصائية والارتباطات (Inferential & Correlational Statistics)</h2>' +
          '<p class="card-sub">ملخّص الاختبارات البارامترية واللابارامترية ومؤشرات حجم الأثر والارتباط.</p></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<a href="/api/owner/export/research.csv" class="btn btn-primary">تحميل البيانات مجهولة الهوية (SPSS/R/Python CSV)</a>' +
            '<a href="/api/owner/export/topics-summary.csv" class="btn btn-secondary">تحميل ملخّص المحاور CSV</a>' +
          '</div></div>' +
          '<div class="stat-grid">' +
            '<div class="stat-box"><h3>توزيع الدقة العام (Accuracy Distribution)</h3>' +
              '<div class="stat-line"><span>Mean ± SD (Bessel n-1)</span><strong class="mono">' + fmt(r.overallAccuracy.mean,'%') + ' ± ' + fmt(r.overallAccuracy.sd) + '</strong></div>' +
              '<div class="stat-line"><span>95% Confidence Interval</span><strong class="mono">[' + fmt(r.overallAccuracy.ci95Low,'%') + ', ' + fmt(r.overallAccuracy.ci95High,'%') + ']</strong></div>' +
              '<div class="stat-line"><span>Median (Q1 – Q3 | IQR)</span><strong class="mono">' + fmt(r.overallAccuracy.median,'%') + ' (' + fmt(r.overallAccuracy.q1) + '–' + fmt(r.overallAccuracy.q3) + ' | ' + fmt(r.overallAccuracy.iqr) + ')</strong></div>' +
              '<div class="stat-line"><span>Skewness / Excess Kurtosis</span><strong class="mono">' + fmt(r.overallAccuracy.skewness) + ' / ' + fmt(r.overallAccuracy.kurtosis) + '</strong></div>' +
              '<div class="stat-line"><span>SEM / Min – Max</span><strong class="mono">' + fmt(r.overallAccuracy.sem) + ' | ' + fmt(r.overallAccuracy.min) + '–' + fmt(r.overallAccuracy.max) + '</strong></div>' +
            '</div>' +
            '<div class="stat-box"><h3>الفروق بين محاور WCAG العشرة (Between-Topics Tests)</h3>' +
              '<div class="stat-line"><span>One-Way ANOVA (Accuracy)</span><strong class="mono">F(' + r.anovaAccuracyAcrossTopics.dfBetween + ',' + r.anovaAccuracyAcrossTopics.dfWithin + ')=' + fmt(r.anovaAccuracyAcrossTopics.fStat) + ', p ' + fmtP(r.anovaAccuracyAcrossTopics.pValue) + '</strong></div>' +
              '<div class="stat-line"><span>Effect Size (Eta-squared η²)</span><strong class="mono">η² = ' + fmt(r.anovaAccuracyAcrossTopics.etaSquared) + '</strong></div>' +
              '<div class="stat-line"><span>Kruskal–Wallis (Accuracy)</span><strong class="mono">H(' + r.kruskalAccuracyAcrossTopics.df + ')=' + fmt(r.kruskalAccuracyAcrossTopics.hStat) + ', p ' + fmtP(r.kruskalAccuracyAcrossTopics.pValue) + '</strong></div>' +
              '<div class="stat-line"><span>Effect Size (Epsilon-sq ε²)</span><strong class="mono">ε² = ' + fmt(r.kruskalAccuracyAcrossTopics.epsilonSquared) + '</strong></div>' +
              '<div class="stat-line"><span>Kruskal–Wallis (Time/Item)</span><strong class="mono">H(' + r.kruskalTimeAcrossTopics.df + ')=' + fmt(r.kruskalTimeAcrossTopics.hStat) + ', p ' + fmtP(r.kruskalTimeAcrossTopics.pValue) + '</strong></div>' +
            '</div>' +
            '<div class="stat-box"><h3>العلاقات والارتباطات (Correlations)</h3>' +
              '<div class="stat-line"><span>السرعة مقابل الدقة (Pearson r)</span><strong class="mono">r = ' + fmt(r.speedAccuracyCorr.pearsonR) + ', p ' + fmtP(r.speedAccuracyCorr.pearsonP) + '</strong></div>' +
              '<div class="stat-line"><span>السرعة مقابل الدقة (Spearman ρ)</span><strong class="mono">ρ = ' + fmt(r.speedAccuracyCorr.spearmanRho) + ', p ' + fmtP(r.speedAccuracyCorr.spearmanP) + '</strong></div>' +
              '<div class="stat-line"><span>تعدّد المحاور مقابل الدقة (r)</span><strong class="mono">r = ' + fmt(r.engagementAccuracyCorr.pearsonR) + ', p ' + fmtP(r.engagementAccuracyCorr.pearsonP) + '</strong></div>' +
              '<div class="stat-line"><span>تعدّد المحاور مقابل الدقة (ρ)</span><strong class="mono">ρ = ' + fmt(r.engagementAccuracyCorr.spearmanRho) + ', p ' + fmtP(r.engagementAccuracyCorr.spearmanP) + '</strong></div>' +
              '<div class="stat-line"><span>مكملو 18/18 محوراً</span><strong class="mono">' + c.fullCompletionPlayers + ' مشارك</strong></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h2>التحليل السيكومتري والوصفي حسب كل محور WCAG 2.2</h2>' +
          '<p class="card-sub">معامل الصعوبة (Difficulty Index p = M/100)، فترة الثقة 95%، الوسيط والمدى الربيعي، وزمن القرار لكل سؤال.</p></div></div>' +
          '<div class="table-wrap"><table><thead><tr>' +
            '<th>المحور</th><th class="num">التحديات</th><th class="num">المحاولات (لاعبين)</th><th class="num">الدقة M ± SD</th><th class="num">95% CI</th><th class="num">Mdn (IQR)</th><th>مستوى الصعوبة</th><th class="num">الزمن/سؤال M±SD</th><th class="num">Mdn (IQR)</th><th class="num">متوسط الأخطاء</th>' +
          '</tr></thead><tbody>' + topicRowsHtml + '</tbody></table></div>' +
        '</div>' +

        '<div class="card"><h2>توزيع درجات الدقة (Accuracy Histogram)</h2>' + histHtml + '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h2>ملخّص إحصائي منسّق (APA 7th & LaTeX)</h2>' +
          '<p class="card-sub">يتحدّث تلقائياً مع كل مشارك جديد — جاهز للنسخ المباشر.</p></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn btn-primary" id="copy-apa-btn">نسخ فقرة APA</button>' +
            '<button type="button" class="btn btn-sky" id="copy-latex-btn">نسخ جدول LaTeX</button>' +
          '</div></div>' +
          '<p id="copy-research-msg" role="status" style="color:#0E8A9E;font-weight:700;margin:0 0 8px" hidden></p>' +
          '<div class="code-box" id="apa-box">' + esc(r.apaSummaryEn) + '</div>' +
          '<div class="code-box" id="latex-box">' + esc(r.latexTable) + '</div>' +
        '</div>';

      /* --- تبويب النشرة والتقييمات والمشتركين --- */
      var issuesHtml = nl.issues.length > 0
        ? nl.issues.map(function(iss){
            var notesHtml = iss.notes.length > 0
              ? iss.notes.map(function(n){
                  return '<div class="note-item"><strong>(' + esc(n.rating) + ')</strong> ' + esc(n.note) + ' <span style="color:#62587D;font-size:0.78rem">— ' + esc(n.createdAt) + '</span></div>';
                }).join('')
              : '<p style="font-size:0.84rem;color:#62587D;margin:8px 0 0">لا توجد ملاحظات نصية مرفقة لهذا العدد بعد.</p>';
            var issueLabel = /^issue-(\d+)$/.test(iss.issueKey)
              ? 'نشرة أخبار الوصولية الرقمية # ' + iss.issueKey.replace('issue-', '')
              : 'عدد بتاريخ: ' + iss.issueKey;
            return '<div class="stat-box" style="margin-bottom:12px">' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:8px">' +
                '<strong>' + esc(issueLabel) + '</strong>' +
                '<span class="pill pill-sky">إجمالي الأصوات: ' + iss.total + ' • مؤشر الرضا: ' + iss.satisfactionPct + '%</span>' +
              '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:10px;font-size:0.88rem">' +
                '<span class="pill pill-sky">ممتاز ومفيد جداً: ' + iss.great + '</span>' +
                '<span class="pill pill-purple">لا بأس: ' + iss.good + '</span>' +
                '<span class="pill pill-peach">يحتاج تحسيناً: ' + iss.needs_improvement + '</span>' +
              '</div>' + notesHtml + '</div>';
          }).join('')
        : '<p style="color:#62587D">لم تُسجَّل تقييمات لأي عدد من النشرة بعد.</p>';

      var q = nl.queue || { dailyLimit: 300, sentToday: 0, remainingToday: 300, activeCampaign: null, recentIssues: [] };
      var quotaLabel = q.dailyLimit > 0
        ? (q.remainingToday + ' / ' + q.dailyLimit)
        : 'مفتوح';
      var quotaSub = q.dailyLimit > 0
        ? ('أُرسل اليوم: ' + q.sentToday + ' رسالة (يُرسل الخادم ' + q.dailyLimit + ' يومياً تلقائياً حتى يكتمل الجميع)')
        : 'لا يوجد حد يومي للإرسال (خطة مدفوعة)';
      var queueStatusHtml = '';
      if (q.activeCampaign) {
        var ac = q.activeCampaign;
        var pctDone = ac.totalRecipients > 0 ? Math.min(100, Math.round((ac.sentCount / ac.totalRecipients) * 100)) : 0;
        queueStatusHtml =
          '<div class="card" style="border-color:#99E2EE;background:#F5FCFD">' +
            '<div class="card-head"><div><h2>حالة الإرسال التراكمي الجاري الآن</h2>' +
            '<p class="card-sub">«' + esc(ac.subject) + '» — أُرسل ' + ac.sentCount + ' من أصل ' + ac.totalRecipients + ' مشترك (' + pctDone + '%) • متبقي ' + ac.pendingCount + ' مشترك' + (ac.estimatedDaysLeft > 0 ? ' (يُستكمل تلقائياً خلال ~' + ac.estimatedDaysLeft + ' يوم)' : '') + '.</p></div>' +
            '<span class="pill pill-sky">جارٍ الإرسال اليومي</span></div>' +
          '</div>';
      }

      var sched = q.schedule || { autoSendEnabled: true, unsentArticlesCount: 0 };
      var schedEnabled = sched.autoSendEnabled !== false;
      var scheduleCardHtml =
        '<div class="card" style="border-color:' + (schedEnabled ? '#99E2EE' : '#FDBA74') + ';background:' + (schedEnabled ? '#F5FCFD' : '#FFF8F1') + '">' +
          '<div class="card-head"><div><h2>الجدول الأسبوعي للتذكير والإرسال التلقائي</h2>' +
          '<p class="card-sub">تذكير إضافة الـ GIFs على بريدك: <strong>كل أحد الساعة 9:30 صباحاً</strong> (بعد نزول المقالات الجديدة) • الإرسال التلقائي للمشتركين: <strong>كل خميس الساعة 9:00 صباحاً</strong> (بتوقيت السعودية) • المقالات الجديدة الجاهزة حالياً: <strong>' + (sched.unsentArticlesCount || 0) + '</strong>.</p></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
            '<span class="pill ' + (schedEnabled ? 'pill-sky' : 'pill-peach') + '">' + (schedEnabled ? 'مفعّل ✓' : 'متوقف مؤقتاً') + '</span>' +
            '<button type="button" class="btn btn-sky" id="owner-reminder-test-btn">إرسال تذكير الـ GIFs لبريدي الآن</button>' +
            '<button type="button" class="btn" id="owner-schedule-toggle-btn" data-enabled="' + (schedEnabled ? '1' : '0') + '">' + (schedEnabled ? 'إيقاف التلقائي مؤقتاً' : 'تفعيل الإرسال التلقائي') + '</button>' +
          '</div></div>' +
          '<p id="owner-schedule-status" role="status" style="margin:6px 0 0;font-weight:700;color:#0E8A9E" hidden></p>' +
        '</div>';

      document.getElementById('panel-newsletter').innerHTML =
        '<div class="kpi-grid">' +
          '<div class="kpi"><span class="kpi-label">المشتركون في النشرة البريدية</span><strong class="kpi-val">' + nl.subscribersCount + '</strong><span class="kpi-sub">من أصل ' + c.registeredUsers + ' مستخدم مسجّل (' + nl.optInRatePct + '%)</span></div>' +
          '<div class="kpi"><span class="kpi-label">حصة الإرسال اليومية المتبقية (Brevo)</span><strong class="kpi-val">' + esc(quotaLabel) + '</strong><span class="kpi-sub">' + esc(quotaSub) + '</span></div>' +
          '<div class="kpi"><span class="kpi-label">إجمالي تقييمات الأعداد</span><strong class="kpi-val">' + nl.totalRatings + '</strong><span class="kpi-sub">عبر ' + nl.issues.length + ' عدد/أعداد</span></div>' +
          '<div class="kpi"><span class="kpi-label">توزيع المشتركين حسب المنصة</span><strong class="kpi-val">' + nl.subscribersByProvider.google + ' / ' + nl.subscribersByProvider.linkedin + '</strong><span class="kpi-sub">Google / LinkedIn (الإيميلات محفوظة بالخادم فقط)</span></div>' +
        '</div>' +
        scheduleCardHtml +
        queueStatusHtml +
        '<div class="card">' +
          '<div class="card-head"><div><h2>تقييمات كل عدد من النشرة البريدية</h2><p class="card-sub">التقييمات الثلاثية + الملاحظات النصية المرسلة من القرّاء. تُرسل النشرة مباشرة من الخادم بمعدل ' + (q.dailyLimit > 0 ? q.dailyLimit + ' مشترك/يوم' : 'إرسال كامل') + ' دون تصدير أو كشف إيميلات المشتركين.</p></div>' +
          '<a href="/api/newsletter/preview" class="btn btn-primary">معاينة النشرة وإضافة الـ GIFs والإرسال ←</a></div>' +
          issuesHtml +
        '</div>';

      /* --- تبويب سجل اللاعبين (بدون عرض الإيميلات حمايةً للخصوصية) --- */
      var playersRows = d.playersTable.length > 0
        ? d.playersTable.map(function(p){
            var actionCell = p.isOwner
              ? '<span class="pill pill-purple">حساب المدير</span>'
              : '<button type="button" class="btn" data-delete-user-id="' + p.userId + '" data-delete-user-name="' + esc(p.name) + '" style="padding:6px 11px;font-size:0.78rem;background:#FDF2F8;color:#9D174D;border:1px solid #FBCFE8;">حذف الحساب</button>';
            return '<tr>' +
              '<td class="mono">' + esc(p.participantCode) + '</td>' +
              '<td><strong>' + esc(p.name) + '</strong></td>' +
              '<td>' + esc(p.provider) + '</td>' +
              '<td class="num">' + p.topicsCompleted + ' / 18</td>' +
              '<td class="num">' + p.attempts + '</td>' +
              '<td class="num">' + fmt(p.avgAccuracy, '%') + '</td>' +
              '<td class="num">' + fmt(p.avgDurationSec, ' ث') + '</td>' +
              '<td>' + (p.newsletterOptIn ? '<span class="pill pill-sky">مشترك ✓</span>' : '<span style="color:#62587D">غير مشترك</span>') + '</td>' +
              '<td class="mono">' + esc(p.createdAt) + '</td>' +
              '<td>' + actionCell + '</td>' +
            '</tr>';
          }).join('')
        : '<tr><td colspan="10" style="text-align:center;color:#62587D">لا يوجد حسابات مسجّلة بعد.</td></tr>';

      document.getElementById('panel-players').innerHTML =
        '<div class="kpi-grid">' +
          '<div class="kpi"><span class="kpi-label">حسابات Google</span><strong class="kpi-val">' + c.googleUsers + '</strong></div>' +
          '<div class="kpi"><span class="kpi-label">حسابات LinkedIn</span><strong class="kpi-val">' + c.linkedinUsers + '</strong></div>' +
          '<div class="kpi"><span class="kpi-label">اللاعبون النشطون</span><strong class="kpi-val">' + c.activePlayers + '</strong></div>' +
          '<div class="kpi"><span class="kpi-label">أكملوا جميع المحاور (18/18)</span><strong class="kpi-val">' + c.fullCompletionPlayers + '</strong></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><div><h2>أداء الحسابات المسجّلة</h2><p class="card-sub">مرتّبة من الأحدث تسجيلاً — تم إخفاء البريد الإلكتروني التزاماً بخصوصية المستخدمين. يمكنكِ حذف أي حساب نهائياً مع جميع نتائجه عند الحاجة.</p></div></div>' +
          '<p id="players-action-status" role="status" style="margin:0 0 10px;font-weight:700;color:#0E8A9E" hidden></p>' +
          '<div class="table-wrap"><table><thead><tr>' +
            '<th class="num">المعرّف</th><th>الاسم</th><th>المزوّد</th><th class="num">المحاور</th><th class="num">المحاولات</th><th class="num">متوسط الدقة</th><th class="num">متوسط الزمن</th><th>النشرة</th><th>تاريخ التسجيل</th><th>إجراء</th>' +
          '</tr></thead><tbody>' + playersRows + '</tbody></table></div>' +
        '</div>';

      /* ربط أزرار حذف الحساب في تبويب سجل اللاعبين */
      var ownerReminderBtn = document.getElementById('owner-reminder-test-btn');
      var ownerSchedToggleBtn = document.getElementById('owner-schedule-toggle-btn');
      var ownerSchedStatus = document.getElementById('owner-schedule-status');
      if (ownerReminderBtn) {
        ownerReminderBtn.addEventListener('click', async function(){
          ownerReminderBtn.disabled = true;
          if (ownerSchedStatus) {
            ownerSchedStatus.textContent = 'جارٍ إرسال رسالة تذكير إضافة الـ GIFs إلى بريدك...';
            ownerSchedStatus.style.color = '#6D28D9';
            ownerSchedStatus.hidden = false;
          }
          try {
            var rRes = await fetch('/api/owner/newsletter/send-reminder-test', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: '{}'
            });
            var rOut = await rRes.json().catch(function(){ return {}; });
            if (ownerSchedStatus) {
              ownerSchedStatus.textContent = rRes.ok && rOut.ok
                ? 'تم إرسال تذكير الـ GIFs التجريبي إلى بريدك بنجاح ✓'
                : (rOut.error || 'تعذّر إرسال التذكير.');
              ownerSchedStatus.style.color = rRes.ok && rOut.ok ? '#0E8A9E' : '#BE185D';
              ownerSchedStatus.hidden = false;
            }
          } catch (e) {
            if (ownerSchedStatus) {
              ownerSchedStatus.textContent = 'تعذّر الاتصال بالخادم لإرسال التذكير.';
              ownerSchedStatus.style.color = '#BE185D';
              ownerSchedStatus.hidden = false;
            }
          }
          ownerReminderBtn.disabled = false;
        });
      }
      if (ownerSchedToggleBtn) {
        ownerSchedToggleBtn.addEventListener('click', async function(){
          var isOn = ownerSchedToggleBtn.getAttribute('data-enabled') === '1';
          ownerSchedToggleBtn.disabled = true;
          try {
            var tRes = await fetch('/api/owner/newsletter/schedule-toggle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ enabled: !isOn })
            });
            var tOut = await tRes.json().catch(function(){ return {}; });
            if (tRes.ok && tOut.ok) {
              window.location.reload();
              return;
            }
            if (ownerSchedStatus) {
              ownerSchedStatus.textContent = tOut.error || 'تعذّر تحديث حالة الجدول.';
              ownerSchedStatus.style.color = '#BE185D';
              ownerSchedStatus.hidden = false;
            }
          } catch (e) {
            if (ownerSchedStatus) {
              ownerSchedStatus.textContent = 'تعذّر الاتصال بالخادم.';
              ownerSchedStatus.style.color = '#BE185D';
              ownerSchedStatus.hidden = false;
            }
          }
          ownerSchedToggleBtn.disabled = false;
        });
      }
      document.querySelectorAll('[data-delete-user-id]').forEach(function(btn){
        btn.addEventListener('click', async function(){
          var uid = Number(btn.getAttribute('data-delete-user-id'));
          var uname = btn.getAttribute('data-delete-user-name') || ('#' + uid);
          var ok = window.confirm('هل أنتِ متأكدة من حذف حساب «' + uname + '» نهائياً مع جميع نتائجه في لوحة الصدارة واشتراك النشرة؟ لا يمكن التراجع عن هذا الإجراء.');
          if (!ok) return;
          var statusEl = document.getElementById('players-action-status');
          btn.disabled = true;
          btn.textContent = 'جارٍ الحذف...';
          try {
            var delRes = await fetch('/api/owner/users/delete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: uid, confirm: true })
            });
            var delOut = await delRes.json().catch(function(){ return {}; });
            if (delRes.ok && delOut.ok) {
              if (statusEl) {
                statusEl.textContent = 'تم حذف حساب «' + uname + '» وجميع بياناته نهائياً ✓ — جارٍ تحديث القائمة...';
                statusEl.style.color = '#0E8A9E';
                statusEl.hidden = false;
              }
              setTimeout(function(){ window.location.reload(); }, 650);
              return;
            }
            if (statusEl) {
              statusEl.textContent = delOut.error || 'تعذّر حذف الحساب.';
              statusEl.style.color = '#BE185D';
              statusEl.hidden = false;
            }
          } catch (e) {
            if (statusEl) {
              statusEl.textContent = 'تعذّر الاتصال بالخادم لحذف الحساب.';
              statusEl.style.color = '#BE185D';
              statusEl.hidden = false;
            }
          }
          btn.disabled = false;
          btn.textContent = 'حذف الحساب';
        });
      });

      /* التبديل بين التبويبات */
      document.querySelectorAll('[data-tab]').forEach(function(btn){
        btn.addEventListener('click', function(){
          var target = btn.getAttribute('data-tab');
          document.querySelectorAll('[data-tab]').forEach(function(b){
            var active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          document.querySelectorAll('.panel').forEach(function(p){
            p.hidden = p.id !== ('panel-' + target);
          });
        });
      });

      /* أزرار النسخ لـ APA و LaTeX */
      var copyMsg = document.getElementById('copy-research-msg');
      async function copyText(text, label){
        try {
          await navigator.clipboard.writeText(text);
          copyMsg.textContent = 'تم نسخ ' + label + ' بنجاح!';
          copyMsg.hidden = false;
        } catch (e) {}
      }
      var apaBtn = document.getElementById('copy-apa-btn');
      var latexBtn = document.getElementById('copy-latex-btn');
      if (apaBtn) apaBtn.addEventListener('click', function(){ copyText(r.apaSummaryEn, 'فقرة APA'); });
      if (latexBtn) latexBtn.addEventListener('click', function(){ copyText(r.latexTable, 'جدول LaTeX'); });
    })();
  </script>
</body>
</html>`;
}
