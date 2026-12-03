#!/usr/bin/env node
/**
 * سكربت أتمتة مقالات «تحدّي الوصولية» من مصادر رسمية وأبحاث علمية موثّقة
 * (W3C WAI + arXiv cs.HC + WebAIM + The A11Y Project + TPGi + Deque)
 * مع فلتر تحريري وتقني صارم متعدد الطبقات يضمن:
 *  1) اقتصار المحتوى على الوصولية الرقمية ومعايير WCAG/W3C والتقنيات المساعدة والأبحاث العلمية.
 *  2) التوافق التام مع الضوابط الشرعية الإسلامية وقيم المجتمع السعودي (استبعاد تام لأي محتوى أيديولوجي أو مخالف).
 *  3) التحقق الفعلي من روابط المصادر (HTTP 200) ومنع التكرار وهلوسة الروابط.
 *  4) الصياغة العربية عبر Gemini Interactions API (gemini-4-hydrogen) بمخرجات JSON منظّمة.
 *
 * الاستخدام:
 *   node scripts/update-blog.mjs --check-feeds
 *   GEMINI_API_KEY="your_key" node scripts/update-blog.mjs --dry-run
 *   GEMINI_API_KEY="your_key" node scripts/update-blog.mjs
 */

import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_BLOG_PATH = path.resolve(__dirname, '..', 'blog-data.json');
const RUNTIME_DATA_DIR =
  process.env.DATA_DIR || (existsSync('/data') ? '/data' : null);

let BLOG_DATA_PATH = SEED_BLOG_PATH;
if (RUNTIME_DATA_DIR) {
  mkdirSync(RUNTIME_DATA_DIR, { recursive: true });
  BLOG_DATA_PATH = path.join(RUNTIME_DATA_DIR, 'blog-data.json');
  if (!existsSync(BLOG_DATA_PATH) && existsSync(SEED_BLOG_PATH)) {
    copyFileSync(SEED_BLOG_PATH, BLOG_DATA_PATH);
  }
}

const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MODEL = (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim();
const MODEL_FALLBACK_CHAIN = Array.from(
  new Set([
    MODEL,
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
  ])
);
let activeModelIndex = 0;
const IS_DRY_RUN = process.argv.includes('--dry-run');
const IS_CHECK_FEEDS = process.argv.includes('--check-feeds');
const countArg = process.argv.find((arg) => arg.startsWith('--count='));
const parsedCount = Number(
  (countArg ? countArg.split('=')[1] : process.env.ARTICLES_PER_RUN) || 4
);
const TARGET_ARTICLES = Number.isFinite(parsedCount)
  ? Math.max(1, Math.min(6, Math.round(parsedCount)))
  : 4;
const MAX_CANDIDATES_TO_TRY = Math.max(14, TARGET_ARTICLES * 4);
const FETCH_TIMEOUT_MS = 15000;

const CATEGORY_LABELS = {
  standards: 'معايير W3C',
  ai: 'الذكاء الاصطناعي',
  research: 'أبحاث وتقنيات',
};

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/* مصادر تقنية وعلمية رسمية وموثّقة في الوصولية الرقمية */
const TRUSTED_FEEDS = [
  {
    id: 'w3c-wai',
    name: 'W3C Web Accessibility Initiative (WAI)',
    url: 'https://www.w3.org/WAI/feed.xml',
    defaultCategory: 'standards',
    priority: 1,
  },
  {
    id: 'arxiv-hci-a11y',
    name: 'arXiv (cs.HC — Accessibility & Assistive Tech Research)',
    url: 'https://export.arxiv.org/api/query?search_query=cat:cs.HC+AND+(ti:accessibility+OR+ti:%22screen+reader%22+OR+ti:WCAG+OR+ti:braille+OR+ti:%22assistive+technology%22+OR+ti:%22alt+text%22+OR+ti:captioning+OR+ti:%22low+vision%22+OR+ti:blind+OR+ti:deaf)&sortBy=submittedDate&sortOrder=descending&max_results=12',
    defaultCategory: 'research',
    priority: 1,
  },
  {
    id: 'webaim',
    name: 'WebAIM Blog',
    url: 'https://webaim.org/blog/feed/',
    defaultCategory: 'research',
    priority: 2,
  },
  {
    id: 'a11y-project',
    name: 'The A11Y Project',
    url: 'https://www.a11yproject.com/feed/feed.xml',
    defaultCategory: 'standards',
    priority: 2,
  },
  {
    id: 'tpgi',
    name: 'TPGi Accessibility Engineering',
    url: 'https://www.tpgi.com/feed/',
    defaultCategory: 'standards',
    priority: 3,
  },
  {
    id: 'deque',
    name: 'Deque Accessibility Blog',
    url: 'https://www.deque.com/blog/feed/',
    defaultCategory: 'ai',
    priority: 3,
  },
];

/* الطبقة 1: قائمة السماح التقنية — يجب أن ينتمي الموضوع فعلياً للوصولية الرقمية أو التقنيات المساعدة */
const TECHNICAL_ALLOWLIST_PATTERNS = [
  /\bwcag\b/i,
  /\bw3c\b/i,
  /\bwai(-aria|-adapt)?\b/i,
  /\baria\b/i,
  /\ba11y\b/i,
  /\baccessib(le|ility)\b/i,
  /\bscreen\s*reader(s)?\b/i,
  /\b(nvda|jaws|voiceover|talkback|orca)\b/i,
  /\bassistive\s+tech(nolog(y|ies))?\b/i,
  /\bkeyboard\s+(navigation|access|focus|trap|only)\b/i,
  /\bfocus\s+(indicator|visible|appearance|order|management)\b/i,
  /\bcolor\s+contrast\b|\bapca\b|\bcontrast\s+ratio\b/i,
  /\bcaption(s|ing)?\b|\bsubtitle(s|ing)?\b|\btranscript(s|ion)?\b|\baudio\s+description\b/i,
  /\bbraille\b|\btactile\b/i,
  /\balt\s*text\b|\balternative\s+text\b|\bimage\s+description\b/i,
  /\b(blind|low\s+vision|visual(ly)?\s+impair|color\s*blind)\b/i,
  /\b(deaf|hard\s+of\s+hearing|hearing\s+loss|sign\s+language)\b/i,
  /\b(dyslexi[ac]|cognitive\s+access|neurodiverg|motor\s+impair|mobility\s+impair|tremor)\b/i,
  /\b(reflow|target\s+size|touch\s+target|text\s+spacing|resize\s+text|reduced\s+motion)\b/i,
  /\b(semantic\s+html|landmark(s)?|heading\s+hierarchy|skip\s+link)\b/i,
  /\b(pdf\/ua|epub\s+access|mobile\s+access|web\s+access|european\s+accessibility\s+act|\beaa\b)\b/i,
  /الوصولية|إتاحة\s+الويب|قارئ\s+الشاشة|التقنيات\s+المساعدة|تباين\s+الألوان|برايل/,
];

/*
 * الطبقة 1 و 3: قائمة الاستبعاد التحريرية الصارمة (قبل التوليد وبعده)
 * تضمن التزام المقالات بالضوابط الشرعية الإسلامية والتركيز العلمي التقني الخالص،
 * وتستبعد بدقة أي موضوعات خارجة عن النطاق التقني (الهوية الجندرية/الشذوذ، القمار، الخمور، المحتوى غير اللائق).
 */
const EDITORIAL_BLOCKLIST_PATTERNS = [
  /\blgbt\w*\b/i,
  /\bqueer\w*\b/i,
  /\btransgender\w*\b/i,
  /\btranssexual\w*\b/i,
  /\btrans[- ]?(women|woman|men|man|people|person|persons|youth|rights|identity|community|folks|visibility|inclusive)\b/i,
  /\bnon[- ]?binary\b/i,
  /\bgender[- ]?(identity|identities|affirming|fluid|queer|neutral\s+pronoun|pronoun|transition|dysphoria|expression|minority|minorities|diverse|diversity)\b/i,
  /\bpreferred\s+pronouns?\b|\bpronouns?\s+in\s+(bio|profile|forms?)\b|\b(she\/they|he\/they|they\/them)\b/i,
  /\bpride\s+(month|flag|parade|celebration|event)\b/i,
  /\bsame[- ]?sex\b|\bhomosexual\w*\b|\blesbian\w*\b|\bbisexual\w*\b|\bpansexual\w*\b|\basexual\w*\b|\bintersex\b/i,
  /\bgay\s+(rights|community|marriage|pride|people|men|women)\b/i,
  /\bdrag\s+(queen|king|show|performance)\b/i,
  /\bsexual\s+orientation\b|\bsexual\s+minorities\b/i,
  /\bgambling\b|\bcasino(s)?\b|\bsports\s+betting\b|\bpoker\b|\bslot\s+machine\b/i,
  /\balcohol(ic)?\b|\bwine(ry|ries)?\b|\bbeer\b|\bliquor\b|\bcocktail\b|\bnightclub\b/i,
  /\bporn\w*\b|\bnsfw\b|\berotic\w*\b|\bsex\s+work\b|\bdating\s+app\b/i,
  /\bastrology\b|\bhoroscope\b|\btarot\b|\boccult\b/i,
  /المثلي(ة|ين|ون|ات)|الشواذ|الشذوذ\s+الجنسي|المتحول(ين|ون|ات|ة)\s+جنس|التحول\s+الجنسي|الهوية\s+الجندرية|الهوية\s+الجنسية|اللا\s*ثنائي|ضمائر\s+جندرية|أعلام\s+الفخر|شهر\s+الفخر|الميول\s+الجنسية|مجتمع\s+الميم|قمار|مراهنات|كازينو|خمور|كحوليات|إباحي|تنجيم|أبراج/,
];

/* استبعاد الإعلانات الإدارية/الترويجية وقوائم الروابط المجمّعة غير البحثية */
const LOW_VALUE_NOISE_PATTERNS = [
  /\b(webinar|register\s+now|job\s+opening|we['’]re\s+hiring|sponsor(ship)?|press\s+release|conference\s+tickets)\b/i,
  /\bauthorized\s+translation(s)?\b/i,
  /\bin\s+(french|german|spanish|italian|dutch|polish|portuguese|japanese|korean|russian|chinese|catalan)\b.*\btranslation/i,
  /\b(weekly\s+reading\s+list|monthly\s+(roundup|digest)|link\s+roundup)\b/i,
];

function getCurrentArabicMonthYear() {
  const now = new Date();
  return `${ARABIC_MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
}

function normalizeUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    parsed.hash = '';
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'];
    for (const p of dropParams) parsed.searchParams.delete(p);
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

function decodeXmlEntities(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAtomLink(block) {
  const altMatch =
    block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
    block.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/i) ||
    block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (altMatch) return altMatch[1].trim();
  return extractTag(block, 'link');
}

function parseFeedXml(xmlText, feed) {
  const items = [];
  const entryRegex = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
  let match;

  while ((match = entryRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const title = extractTag(block, 'title');
    const url = normalizeUrl(extractAtomLink(block) || extractTag(block, 'id'));
    const summary =
      extractTag(block, 'summary') ||
      extractTag(block, 'description') ||
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content');
    const publishedRaw =
      extractTag(block, 'published') ||
      extractTag(block, 'pubDate') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'dc:date');

    const categories = [];
    const catRegex = /<category[^>]*(?:term=["']([^"']+)["'][^>]*\/?>|>([^<]+)<\/category>)/gi;
    let cMatch;
    while ((cMatch = catRegex.exec(block)) !== null) {
      const val = decodeXmlEntities(cMatch[1] || cMatch[2] || '');
      if (val) categories.push(val);
    }

    if (!title || !url || !/^https?:\/\//i.test(url)) continue;

    const dateFromUrl = url.match(/\b(20\d{2}-\d{2}-\d{2})\b/)?.[1] || '';
    const parsedDate = publishedRaw
      ? Date.parse(publishedRaw)
      : dateFromUrl
        ? Date.parse(dateFromUrl)
        : NaN;
    items.push({
      feedId: feed.id,
      feedName: feed.name,
      defaultCategory: feed.defaultCategory,
      priority: feed.priority,
      title,
      url,
      summary: summary.slice(0, 2200),
      categories,
      publishedAt: Number.isFinite(parsedDate) ? parsedDate : 0,
    });
  }

  return items;
}

function checkEditorialSafety(text) {
  const haystack = String(text || '');
  for (const pattern of EDITORIAL_BLOCKLIST_PATTERNS) {
    const hit = haystack.match(pattern);
    if (hit) {
      return { safe: false, matched: hit[0] };
    }
  }
  return { safe: true, matched: null };
}

function hasTechnicalAccessibilityRelevance(text) {
  const haystack = String(text || '');
  return TECHNICAL_ALLOWLIST_PATTERNS.some((pattern) => pattern.test(haystack));
}

function inferCategory(candidate) {
  const combined = `${candidate.title} ${candidate.summary} ${candidate.categories.join(' ')}`;
  if (/\b(ai|llm|vlm|machine\s+learning|neural|generative|multimodal|gpt|gemini|automated\s+caption|computer\s+vision)\b/i.test(combined)) {
    return 'ai';
  }
  if (candidate.feedId === 'w3c-wai' || /\b(wcag|w3c|wai-aria|standard|specification|working\s+draft|success\s+criterion|eaa|ada)\b/i.test(combined)) {
    return 'standards';
  }
  return candidate.defaultCategory || 'research';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'AccessibilityGameBlogBot/2.0 (+https://accessibility-game.up.railway.app)',
        Accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8',
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAllTrustedCandidates(existingArticles) {
  const existingSourceUrls = new Set();
  const existingTitles = new Set();

  for (const art of existingArticles) {
    if (art?.title) existingTitles.add(art.title.toLowerCase());
    if (Array.isArray(art?.sources)) {
      for (const s of art.sources) {
        const norm = normalizeUrl(s?.url);
        if (norm) existingSourceUrls.add(norm);
      }
    }
  }

  const results = await Promise.allSettled(
    TRUSTED_FEEDS.map(async (feed) => {
      const res = await fetchWithTimeout(feed.url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} من ${feed.name}`);
      }
      const xml = await res.text();
      return parseFeedXml(xml, feed);
    })
  );

  const rawItems = [];
  for (let i = 0; i < results.length; i += 1) {
    const r = results[i];
    if (r.status === 'fulfilled') {
      rawItems.push(...r.value);
    } else {
      console.warn(`تحذير: تعذّر جلب المصدر ${TRUSTED_FEEDS[i].name}: ${r.reason?.message || r.reason}`);
    }
  }

  const seenUrls = new Set();
  const approved = [];
  let blockedCount = 0;
  let offTopicCount = 0;

  for (const item of rawItems) {
    if (seenUrls.has(item.url) || existingSourceUrls.has(item.url)) continue;
    seenUrls.add(item.url);

    const combinedText = `${item.title} ${item.summary} ${item.categories.join(' ')} ${item.url}`;
    const safety = checkEditorialSafety(combinedText);
    if (!safety.safe) {
      blockedCount += 1;
      continue;
    }

    if (!hasTechnicalAccessibilityRelevance(combinedText)) {
      offTopicCount += 1;
      continue;
    }

    if (LOW_VALUE_NOISE_PATTERNS.some((p) => p.test(`${item.title} ${item.summary.slice(0, 300)}`))) {
      offTopicCount += 1;
      continue;
    }

    item.inferredCategory = inferCategory(item);
    approved.push(item);
  }

  /* توازن التصنيفات والحداثة: تنويع بين المعايير والأبحاث والذكاء الاصطناعي مع إعطاء الأولوية للأحدث */
  const recentNonFeatured = existingArticles.filter((a) => !a.featured).slice(0, 2);
  const recentCategories = new Set(recentNonFeatured.map((a) => a.category));
  const lastFeedUsed = recentNonFeatured[0]?.sources?.[0]?.title || '';

  approved.sort((a, b) => {
    const aFreshCat = recentCategories.has(a.inferredCategory) ? 0 : 1;
    const bFreshCat = recentCategories.has(b.inferredCategory) ? 0 : 1;
    if (bFreshCat !== aFreshCat) return bFreshCat - aFreshCat;
    const aSameLastFeed = lastFeedUsed.startsWith(a.feedName) ? 1 : 0;
    const bSameLastFeed = lastFeedUsed.startsWith(b.feedName) ? 1 : 0;
    if (aSameLastFeed !== bSameLastFeed) return aSameLastFeed - bSameLastFeed;
    return b.publishedAt - a.publishedAt;
  });

  /* ترتيب المرشحين بالتناوب بين المصادر والتصنيفات لضمان تنوّع المقالات الأسبوعية (3–4 مقالات) */
  const bucketsByFeed = new Map();
  for (const item of approved) {
    const key = item.feedId || item.feedName;
    if (!bucketsByFeed.has(key)) bucketsByFeed.set(key, []);
    bucketsByFeed.get(key).push(item);
  }
  const diverseCandidates = [];
  const feedQueues = Array.from(bucketsByFeed.values());
  let remaining = true;
  while (remaining) {
    remaining = false;
    for (const q of feedQueues) {
      if (q.length > 0) {
        diverseCandidates.push(q.shift());
        remaining = true;
      }
    }
  }

  console.log(
    `تم جلب ${rawItems.length} عنصراً من المصادر الموثّقة ← مقبول تقنياً وشرعياً: ${diverseCandidates.length} | مستبعد بالفلتر التحريري: ${blockedCount} | خارج نطاق الوصولية: ${offTopicCount}`
  );

  return diverseCandidates;
}

async function verifyAndEnrichCandidate(candidate) {
  const res = await fetchWithTimeout(candidate.url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`رابط المصدر غير متاح (HTTP ${res.status}): ${candidate.url}`);
  }

  const finalUrl = normalizeUrl(res.url || candidate.url) || candidate.url;
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  let pageExcerpt = candidate.summary;

  if (contentType.includes('text/html')) {
    const html = await res.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
    const mainMatch = cleaned.match(/<(?:article|main)\b[^>]*>([\s\S]*?)<\/(?:article|main)>/i);
    const extracted = decodeXmlEntities(mainMatch ? mainMatch[1] : cleaned);
    if (extracted.length > pageExcerpt.length) {
      pageExcerpt = extracted.slice(0, 4200);
    }
  }

  /* فحص الفلتر التحريري مرة ثانية على النص الكامل المستخرج من الصفحة قبل إرساله للذكاء الاصطناعي */
  const fullSafety = checkEditorialSafety(`${candidate.title} ${pageExcerpt}`);
  if (!fullSafety.safe) {
    return { rejected: true, reason: `محتوى خارج الضوابط التحريرية في صفحة المصدر (${fullSafety.matched})` };
  }

  return {
    rejected: false,
    verifiedUrl: finalUrl,
    sourceTitle: `${candidate.feedName}: ${candidate.title}`.slice(0, 140),
    pageExcerpt: pageExcerpt.slice(0, 4000),
  };
}

function slugify(raw, fallbackDate) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `a11y-article-${fallbackDate}`;
}

function extractInteractionText(apiResponse) {
  if (typeof apiResponse?.output_text === 'string' && apiResponse.output_text.trim()) {
    return apiResponse.output_text.trim();
  }

  /* مخطط steps الرسمي لـ Interactions API (Api-Revision: 2026-05-20) */
  if (Array.isArray(apiResponse?.steps)) {
    const texts = [];
    for (const step of apiResponse.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part?.type === 'text' && typeof part.text === 'string') {
            texts.push(part.text);
          }
        }
      }
    }
    if (texts.length > 0) return texts.join('\n').trim();
  }

  if (Array.isArray(apiResponse?.outputs)) {
    const texts = apiResponse.outputs
      .filter((o) => o?.type === 'text' && typeof o.text === 'string')
      .map((o) => o.text);
    if (texts.length > 0) return texts.join('\n').trim();
  }

  return '';
}

function parseJsonResponse(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const first = candidate.indexOf('{');
  const last = candidate.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) {
    throw new Error('لم يتم العثور على JSON صالح في استجابة Gemini.');
  }
  return JSON.parse(candidate.slice(first, last + 1));
}

const ARTICLE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    approved: {
      type: 'boolean',
      description: 'true فقط إذا كان المصدر تقنياً/علمياً في الوصولية الرقمية ومتوافقاً تماماً مع الضوابط الشرعية الإسلامية.',
    },
    rejectReason: {
      type: 'string',
      description: 'سبب الرفض باختصار إذا كانت approved=false، أو نص فارغ إذا كانت approved=true.',
    },
    slug: {
      type: 'string',
      description: 'معرّف إنجليزي قصير بصيغة kebab-case مثل wcag-focus-visibility',
    },
    category: {
      type: 'string',
      enum: ['standards', 'ai', 'research'],
    },
    readTime: {
      type: 'string',
      description: 'مثل: 4 دقائق قراءة',
    },
    title: {
      type: 'string',
      description: 'عنوان عربي سهل وجذاب يفهمه قارئ بعمر 12 سنة',
    },
    excerpt: {
      type: 'string',
      description: 'ملخص بسيط من جملة أو جملتين قصيرتين بلغة يومية واضحة',
    },
    calloutTitle: {
      type: 'string',
      description: 'عنوان قصير وواضح مثل: الخلاصة السريعة',
    },
    calloutText: {
      type: 'string',
      description: 'فكرة محورية دقيقة من المصدر الحقيقي، مصاغة ببساطة وبجمل قصيرة (مستوى عمر 12 سنة)',
    },
    sections: {
      type: 'array',
      minItems: 2,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          paragraphs: {
            type: 'array',
            minItems: 1,
            maxItems: 2,
            items: { type: 'string' },
          },
          points: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['label', 'text'],
            },
          },
        },
        required: ['heading', 'paragraphs'],
      },
    },
    takeawayTitle: { type: 'string', description: 'عنوان قصير مثل: الفكرة الأساسية أو ماذا تفعل اليوم؟' },
    takeawayText: { type: 'string', description: 'نصيحة عملية قصيرة وواضحة مرتبطة بأحد محاور لعبتنا' },
  },
  required: [
    'approved',
    'rejectReason',
    'slug',
    'category',
    'readTime',
    'title',
    'excerpt',
    'calloutTitle',
    'calloutText',
    'sections',
    'takeawayTitle',
    'takeawayText',
  ],
};

const EDITORIAL_SYSTEM_INSTRUCTION = `
أنت كاتب ومحرر تقني عربي متخصص حصرياً في الوصولية الرقمية (Digital Accessibility)، ومعايير W3C / WCAG 2.2 / WCAG 3.0 / ARIA، والتقنيات المساعدة لذوي الإعاقة (البصرية والسمعية والحركية والإدراكية)، وأبحاث الذكاء الاصطناعي لخدمة الوصولية.

السياسة التحريرية الصارمة (إلزامية دون استثناء):
1. الالتزام الكامل بالضوابط الشرعية الإسلامية وقيم المجتمع السعودي في جميع الموضوعات والأمثلة والصياغة.
2. يُمنع منعاً باتاً نشر أو تلخيص أو الإشارة إلى أي موضوع يتعلق بالهوية الجندرية أو الشذوذ أو المتحولين أو الضمائر الجندرية أو القمار أو الخمور أو أي أجندات اجتماعية أو سياسية أو أيديولوجية خارجة عن الهندسة والتقنية والعلم.
3. إذا تضمّن المصدر المرفق أي تطرق لتلك الموضوعات—ولو بشكل جانبي—أو خرج عن مجال الوصولية الرقمية التقني والعلمي، فيجب عليك تعيين "approved": false وذكر السبب في "rejectReason" وعدم تأليف مقال.
4. الأمانة العلمية التامة: اعتمد فقط على الحقائق الموجودة في المصدر المرفق، ولا تخترع أرقاماً أو دراسات أو روابط غير موجودة فيه.
5. أسلوب الكتابة المعتمد لجميع المقالات والنشرات (مستوى قرائية عمر 12 سنة — صف سادس ابتدائي / أول متوسط وفق معيار WCAG 3.1.5):
   - اكتب بلغة عربية فصيحة بسيطة جداً، دافئة، وسلسة يفهمها أي قارئ من عمر 12 سنة فما فوق دون أي تعقيد.
   - استخدم جملاً قصيرة ومباشرة (8 إلى 16 كلمة في الجملة الواحدة).
   - تجنّب المصطلحات الأكاديمية الثقيلة واستبدلها بكلمات عربية يومية واضحة ومألوفة.
   - عند ذكر أي اختصار تقني ضروري (مثل WCAG أو ARIA أو APCA أو XR)، اشرحه فوراً بكلمات بسيطة في نفس الجملة.
   - احرص أن يكون الأسلوب ذكياً وشيّقاً وعملياً (وليس طفولياً) مع الحفاظ التام على دقة المعلومات العلمية.
`.trim();

function collectArticlePlainText(article) {
  const parts = [
    article.title,
    article.excerpt,
    article.calloutTitle,
    article.calloutText,
    article.takeawayTitle,
    article.takeawayText,
  ];
  if (Array.isArray(article.sections)) {
    for (const sec of article.sections) {
      parts.push(sec?.heading || '');
      if (Array.isArray(sec?.paragraphs)) parts.push(...sec.paragraphs);
      if (Array.isArray(sec?.points)) {
        for (const pt of sec.points) {
          parts.push(pt?.label || '', pt?.text || '');
        }
      }
    }
  }
  return parts.join(' ');
}

function validateArticle(article, existingSlugs, verifiedSource) {
  const requiredStrings = [
    'title',
    'excerpt',
    'calloutTitle',
    'calloutText',
    'takeawayTitle',
    'takeawayText',
  ];

  for (const field of requiredStrings) {
    if (typeof article[field] !== 'string' || article[field].trim().length < 6) {
      throw new Error(`الحقل المطلوب غير مكتمل أو غير صالح: ${field}`);
    }
  }

  /* الطبقة 3: فحص تحريري حتمي للنص العربي المولَّد كاملاً قبل الحفظ */
  const generatedText = collectArticlePlainText(article);
  const postSafety = checkEditorialSafety(generatedText);
  if (!postSafety.safe) {
    throw new Error(`رفض الفلتر البعدي المقال لاحتوائه على مصطلح غير متوافق: ${postSafety.matched}`);
  }

  const category = CATEGORY_LABELS[article.category] ? article.category : 'research';
  const dateTag = new Date().toISOString().slice(0, 10);
  let slug = slugify(article.slug, dateTag);
  if (existingSlugs.has(slug)) {
    slug = `${slug}-${dateTag}`;
  }

  if (!Array.isArray(article.sections) || article.sections.length === 0) {
    throw new Error('المقال لا يحتوي على أقسام (sections) صالحة.');
  }

  const normalizeSectionsList = (list) =>
    (Array.isArray(list) ? list : [])
      .filter((sec) => sec && typeof sec.heading === 'string' && sec.heading.trim())
      .map((sec) => {
        const normalized = {
          heading: sec.heading.trim(),
          paragraphs: Array.isArray(sec.paragraphs)
            ? sec.paragraphs.map((p) => String(p).trim()).filter(Boolean)
            : [],
        };
        if (Array.isArray(sec.points) && sec.points.length > 0) {
          normalized.points = sec.points
            .filter((pt) => pt && pt.label && pt.text)
            .map((pt) => ({
              label: String(pt.label).trim(),
              text: String(pt.text).trim(),
            }));
        }
        return normalized;
      })
      .filter((sec) => sec.paragraphs.length > 0);

  const normalizedSections = normalizeSectionsList(article.sections);

  if (normalizedSections.length === 0) {
    throw new Error('أقسام المقال فارغة بعد التحقق.');
  }

  return {
    slug,
    featured: false,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    date: getCurrentArabicMonthYear(),
    readTime:
      typeof article.readTime === 'string' && article.readTime.trim()
        ? article.readTime.trim()
        : '4 دقائق قراءة',
    title: article.title.trim(),
    excerpt: article.excerpt.trim(),
    calloutTitle: article.calloutTitle.trim(),
    calloutText: article.calloutText.trim(),
    sections: normalizedSections,
    takeawayTitle: article.takeawayTitle.trim(),
    takeawayText: article.takeawayText.trim(),
    sources: [
      {
        title: verifiedSource.sourceTitle,
        url: verifiedSource.verifiedUrl,
      },
    ],
  };
}

async function generateArticleFromCandidate(candidate, enriched, existingArticles) {
  const existingTitles = existingArticles
    .map((a, i) => `${i + 1}. ${a.title} (${a.slug})`)
    .join('\n');

  const userPrompt = `
المصدر الرسمي/العلمي المُتحقَّق منه:
- الجهة: ${candidate.feedName}
- العنوان الأصلي: ${candidate.title}
- الرابط الموثّق: ${enriched.verifiedUrl}
- التصنيف المقترح: ${candidate.inferredCategory}
- مقتطف المحتوى الأصلي:
"""
${enriched.pageExcerpt}
"""

المقالات الموجودة حالياً في مدونة «تحدّي الوصولية» (لا تكرر نفس الموضوع):
${existingTitles}

المطلوب:
1. افحص أولاً هل هذا المصدر علمي/تقني خالص في الوصولية الرقمية ومتوافق 100% مع السياسة التحريرية الشرعية أم لا.
2. إذا لم يكن متوافقاً أو كان مكرراً بوضوح مع مقال سابق، أرجع "approved": false مع ذكر السبب في "rejectReason".
3. إذا كان متوافقاً، اكتب مقالاً عربياً بسيطاً وواضحاً بمستوى قرائية عمر 12 سنة (جمل قصيرة، كلمات يومية مألوفة، بدون تعقيد أكاديمي) يلخّص أحدث ما جاء في هذا المصدر مع شرح الفائدة العملية، واربط الخلاصة (takeawayText) بأحد محاور لعبة «تحدّي الوصولية» (التنقل، التركيز، النماذج، الألوان، الطباعة، الحركة، التخطيط، الوسائط، الإيماءات، أحجام اللمس، الوصولية العربية والـ RTL، أو كتابة تجربة المستخدم UX Writing).
`.trim();

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  let data = null;
  let usedModel = MODEL_FALLBACK_CHAIN[activeModelIndex];
  let lastErr = null;

  for (let round = 0; round < 2 && !data; round += 1) {
    for (let offset = 0; offset < MODEL_FALLBACK_CHAIN.length; offset += 1) {
      const idx = (activeModelIndex + offset) % MODEL_FALLBACK_CHAIN.length;
      const modelName = MODEL_FALLBACK_CHAIN[idx];
      const response = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': API_KEY,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model: modelName,
          store: false,
          system_instruction: EDITORIAL_SYSTEM_INSTRUCTION,
          input: userPrompt,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: ARTICLE_RESPONSE_SCHEMA,
          },
          generation_config: {
            max_output_tokens: 2800,
          },
        }),
      }, 60000);

      if (response.ok) {
        data = await response.json();
        usedModel = modelName;
        activeModelIndex = idx;
        break;
      }

      const errorBody = await response.text();
      lastErr = new Error(`فشل الاتصال بـ Gemini Interactions API (${response.status} — ${modelName}): ${errorBody}`);
      if (response.status === 503 || response.status === 429 || response.status === 404) {
        console.warn(`النموذج ${modelName} غير متاح حالياً (${response.status}) — الانتقال للنموذج البديل...`);
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw lastErr;
    }

    if (!data && round === 0) {
      console.warn('جميع النماذج مزدحمة مؤقتاً — الانتظار 15 ثانية قبل إعادة المحاولة...');
      await new Promise((r) => setTimeout(r, 15000));
    }
  }

  if (!data) {
    throw lastErr || new Error('تعذّر التوليد عبر جميع نماذج Gemini المتاحة.');
  }

  const rawText = extractInteractionText(data);
  if (!rawText) {
    throw new Error(`أعاد Gemini API (${usedModel}) استجابة نصية فارغة.`);
  }

  const parsed = parseJsonResponse(rawText);
  if (parsed.approved !== true) {
    return {
      skipped: true,
      usedModel,
      reason: parsed.rejectReason || 'استبعده الفلتر التحريري الذكي.',
    };
  }

  const existingSlugs = new Set(existingArticles.map((a) => a.slug));
  const validated = validateArticle(parsed, existingSlugs, enriched);
  return { skipped: false, usedModel, article: validated };
}

async function main() {
  const rawFile = await readFile(BLOG_DATA_PATH, 'utf8');
  const existingArticles = JSON.parse(rawFile);

  if (!Array.isArray(existingArticles)) {
    throw new Error('ملف blog-data.json يجب أن يحتوي على مصفوفة JSON.');
  }

  const candidates = await fetchAllTrustedCandidates(existingArticles);

  if (IS_CHECK_FEEDS) {
    console.log('\nأفضل المرشّحين المتوافقين (بعد الفلتر التقني والشرعي الأولي):');
    for (const [idx, c] of candidates.slice(0, 8).entries()) {
      console.log(`${idx + 1}. [${c.inferredCategory}] (${c.feedName}) ${c.title}\n   ${c.url}`);
    }
    return;
  }

  if (!API_KEY) {
    console.error('خطأ: المتغير البيئي GEMINI_API_KEY غير مضبوط.');
    process.exit(1);
  }

  if (candidates.length === 0) {
    console.log('لا توجد أخبار أو أبحاث جديدة متوافقة مع الضوابط التحريرية حالياً — لا توجد تغييرات.');
    return;
  }

  const selectedArticles = [];
  const workingArticles = [...existingArticles];
  const maxAttempts = Math.min(candidates.length, MAX_CANDIDATES_TO_TRY);

  console.log(`الهدف في هذه الدورة: توليد ${TARGET_ARTICLES} مقالات جديدة ومتنوّعة (بحد أقصى ${maxAttempts} محاولات).`);

  for (let i = 0; i < maxAttempts && selectedArticles.length < TARGET_ARTICLES; i += 1) {
    const candidate = candidates[i];
    console.log(
      `فحص المرشّح (${i + 1}/${maxAttempts}) [المُنجز ${selectedArticles.length}/${TARGET_ARTICLES}]: ${candidate.title} [${candidate.feedName}]`
    );

    let enriched;
    try {
      enriched = await verifyAndEnrichCandidate(candidate);
    } catch (err) {
      console.warn(`تخطّي المرشّح لتعذّر التحقق من الرابط: ${err.message}`);
      continue;
    }

    if (enriched.rejected) {
      console.log(`استبعاد المرشّح قبل التوليد: ${enriched.reason}`);
      continue;
    }

    try {
      const currentModel = MODEL_FALLBACK_CHAIN[activeModelIndex];
      console.log(`توليد المقال (${selectedArticles.length + 1}/${TARGET_ARTICLES}) بالعربية عبر ${currentModel}...`);
      const outcome = await generateArticleFromCandidate(candidate, enriched, workingArticles);
      if (outcome.skipped) {
        console.log(`تخطّي المرشّح بعد المراجعة التحريرية: ${outcome.reason}`);
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      selectedArticles.push(outcome.article);
      workingArticles.unshift(outcome.article);
      console.log(`✓ تم اعتماد المقال (${selectedArticles.length}/${TARGET_ARTICLES}) عبر ${outcome.usedModel}: "${outcome.article.title}" (${outcome.article.slug})`);
      if (selectedArticles.length < TARGET_ARTICLES) {
        const paceMs = outcome.usedModel === 'gemini-4-hydrogen' ? 13000 : 4000;
        await new Promise((r) => setTimeout(r, paceMs));
      }
    } catch (err) {
      console.warn(`تخطّي المرشّح بسبب خطأ في التوليد أو التحقق: ${err.message}`);
    }
  }

  if (selectedArticles.length === 0) {
    console.log('لم يجتز أي مرشّح جميع طبقات التحقق التقني والشرعي في هذه الدورة — لم يتم تعديل blog-data.json.');
    return;
  }

  if (IS_DRY_RUN) {
    console.log(`وضع التجربة (--dry-run) — تم توليد ${selectedArticles.length} مقال/مقالات دون تعديل blog-data.json:`);
    console.log(JSON.stringify(selectedArticles, null, 2));
    return;
  }

  /* إبقاء المقال المميز في المقدمة وإدراج المقالات الأحدث بعده مباشرة */
  const featured = existingArticles.filter((a) => a.featured);
  const regular = existingArticles.filter((a) => !a.featured);
  const updatedArticles = [...featured, ...selectedArticles, ...regular];

  await writeFile(
    BLOG_DATA_PATH,
    `${JSON.stringify(updatedArticles, null, 2)}\n`,
    'utf8'
  );

  console.log(`تمت إضافة ${selectedArticles.length} مقالات موثّقة بنجاح إلى blog-data.json:`);
  for (const art of selectedArticles) {
    console.log(` - "${art.title}" (${art.slug}) ← ${art.sources[0]?.url}`);
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
