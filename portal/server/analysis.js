// Derives training insights from a Codeforces submission history.
// Everything here is computed heuristics over the public user.status data,
// not an ML model. The UI labels it as automated diagnostics.

export function problemKey(p) {
  if (!p || p.contestId == null) return null;
  return `${p.contestId}:${p.index}`;
}

export function problemUrl(p) {
  if (!p || p.contestId == null) return '#';
  if (p.contestId >= 100000) {
    return `https://codeforces.com/gym/${p.contestId}/problem/${p.index}`;
  }
  return `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`;
}

const VERDICT_LABELS = {
  OK: 'AC',
  WRONG_ANSWER: 'WA',
  TIME_LIMIT_EXCEEDED: 'TLE',
  MEMORY_LIMIT_EXCEEDED: 'MLE',
  RUNTIME_ERROR: 'RE',
  COMPILATION_ERROR: 'CE',
  PRESENTATION_ERROR: 'PE',
  IDLENESS_LIMIT_EXCEEDED: 'ILE',
  SKIPPED: 'Skipped',
  TESTING: 'Testing',
  CHALLENGED: 'Hacked',
};

const VERDICT_LABELS_AR = {
  SKIPPED: 'اتخطت',
  TESTING: 'بتتجرّب',
  CHALLENGED: 'اتخترقت',
};

// Verdict codes (AC, WA, TLE, ...) are the same in every language and every
// contestant already reads them; only the few word-shaped ones get translated.
export function verdictLabel(v, lang = 'en') {
  if (lang === 'ar' && VERDICT_LABELS_AR[v]) return VERDICT_LABELS_AR[v];
  return VERDICT_LABELS[v] || v || 'N/A';
}

function groupByProblem(submissions) {
  const map = new Map();
  // submissions come newest-first from the API; sort oldest-first per problem
  const sorted = [...submissions].sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);
  for (const s of sorted) {
    const key = problemKey(s.problem);
    if (!key) continue;
    if (!map.has(key)) map.set(key, { problem: s.problem, submissions: [] });
    map.get(key).submissions.push(s);
  }
  return map;
}

// Full per-tag table: every tag seen in the window, with attempts, solves and
// solve rate. Takes a submission list or the problem map from groupByProblem,
// so computeStats and the team page share one implementation.
export function computeTagStats(input) {
  const groups = input instanceof Map ? input : groupByProblem(input);
  const tagStats = new Map(); // tag -> {attempted, solved}
  for (const [, g] of groups) {
    const ok = g.submissions.some((s) => s.verdict === 'OK');
    for (const t of g.problem.tags || []) {
      if (!tagStats.has(t)) tagStats.set(t, { tag: t, attempted: 0, solved: 0 });
      tagStats.get(t).attempted += 1;
      if (ok) tagStats.get(t).solved += 1;
    }
  }
  return [...tagStats.values()]
    .map((t) => ({
      ...t,
      acRate: t.attempted ? Math.round((t.solved / t.attempted) * 100) : 0,
    }))
    .sort((a, b) => b.attempted - a.attempted || a.tag.localeCompare(b.tag));
}

export function computeStats(submissions) {
  const groups = groupByProblem(submissions);
  const solvedKeys = new Set();
  let firstTrySolved = 0;
  const verdictCounts = {};
  const ratedSolved = [];

  for (const [key, g] of groups) {
    const ok = g.submissions.some((s) => s.verdict === 'OK');
    const firstOk = g.submissions[0] && g.submissions[0].verdict === 'OK';
    for (const s of g.submissions) {
      verdictCounts[s.verdict] = (verdictCounts[s.verdict] || 0) + 1;
    }
    if (ok) {
      solvedKeys.add(key);
      if (firstOk) firstTrySolved += 1;
      if (g.problem.rating) ratedSolved.push(g.problem.rating);
    }
  }

  const solved = solvedKeys.size;
  const attempted = groups.size;

  const tags = computeTagStats(groups);

  const strengths = tags
    .filter((t) => t.attempted >= 5)
    .sort((a, b) => b.acRate - a.acRate || b.solved - a.solved)
    .slice(0, 3);

  const weaknesses = tags
    .filter((t) => t.attempted >= 3)
    .sort((a, b) => a.acRate - b.acRate || b.attempted - a.attempted)
    .slice(0, 3);

  const totalSubs = submissions.length;
  const okSubs = verdictCounts.OK || 0;

  return {
    solved,
    attempted,
    firstTryAcRate: solved ? Math.round((firstTrySolved / solved) * 1000) / 10 : 0,
    acSubmissionRate: totalSubs ? Math.round((okSubs / totalSubs) * 1000) / 10 : 0,
    verdictCounts,
    strengths,
    weaknesses,
    avgSolvedRating: ratedSolved.length
      ? Math.round(ratedSolved.reduce((a, b) => a + b, 0) / ratedSolved.length)
      : null,
    solvedKeys: [...solvedKeys],
    submissionsAnalyzed: totalSubs,
  };
}

export function computeUpsolving(submissions, lang = 'en') {
  const groups = groupByProblem(submissions);
  const queue = [];
  for (const [key, g] of groups) {
    const ok = g.submissions.some((s) => s.verdict === 'OK');
    if (ok) continue;
    // Only real attempts count (ignore compilation errors alone)
    const attempts = g.submissions.filter((s) => s.verdict && s.verdict !== 'COMPILATION_ERROR');
    if (attempts.length === 0) continue;
    const last = attempts[attempts.length - 1];
    queue.push({
      key,
      name: `${g.problem.index}. ${g.problem.name}`,
      contest: g.problem.contestId,
      contestName: `Codeforces Contest ${g.problem.contestId}`,
      rating: g.problem.rating || null,
      tags: g.problem.tags || [],
      attempts: attempts.length,
      lastVerdict: verdictLabel(last.verdict, lang),
      lastVerdictRaw: last.verdict,
      passedTests: last.passedTestCount,
      timeLimitMs: g.problem.timeLimitMillis,
      memoryLimitBytes: g.problem.memoryLimitBytes,
      url: problemUrl(g.problem),
      status: attempts.length >= 3 ? 'IN_PROGRESS' : 'PENDING',
    });
  }
  queue.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  return queue;
}

export function computeActivity(submissions, limit = 8, lang = 'en') {
  return submissions.slice(0, limit).map((s) => ({
    id: s.id,
    timeSeconds: s.creationTimeSeconds,
    problem: `${s.problem.index}. ${s.problem.name}`,
    rating: s.problem.rating || null,
    verdict: verdictLabel(s.verdict, lang),
    verdictRaw: s.verdict,
    passedTests: s.passedTestCount,
    timeMs: s.timeConsumedMillis,
    memoryBytes: s.memoryConsumedBytes,
    language: s.programmingLanguage,
    url: problemUrl(s.problem),
  }));
}

export const TOPIC_LABELS = {
  'number theory': 'Number Theory',
  math: 'Math',
  combinatorics: 'Combinatorics',
  graphs: 'Graph Algorithms',
  'dfs and similar': 'DFS & Traversal',
  trees: 'Trees',
  dp: 'Dynamic Programming',
  greedy: 'Greedy',
  'binary search': 'Binary Search',
  'data structures': 'Data Structures',
  strings: 'Strings',
  implementation: 'Implementation',
};

export function computeTopicCoverage(submissions) {
  const groups = groupByProblem(submissions);
  const cov = new Map();
  for (const [, g] of groups) {
    const ok = g.submissions.some((s) => s.verdict === 'OK');
    for (const t of g.problem.tags || []) {
      const label = TOPIC_LABELS[t];
      if (!label) continue;
      if (!cov.has(label)) cov.set(label, { topic: label, tag: t, attempted: 0, solved: 0 });
      cov.get(label).attempted += 1;
      if (ok) cov.get(label).solved += 1;
    }
  }
  return [...cov.values()]
    .filter((c) => c.attempted >= 2)
    .map((c) => ({ ...c, pct: Math.round((c.solved / c.attempted) * 100) }))
    .sort((a, b) => b.attempted - a.attempted)
    .slice(0, 6);
}

export function buildAnalysisSummary(stats, handle, lang = 'en') {
  const ar = lang === 'ar';
  if (stats.submissionsAnalyzed === 0) {
    return ar
      ? `Codeforces لسه مفيهاش أي submissions لـ ${handle}، فمفيش حاجة نتحللها. حل كام مسألة والصفحة هتمتلي لوحدها.`
      : `Codeforces has no submissions for ${handle} yet, so there is nothing to analyse. Solve a few problems and this page fills itself in.`;
  }
  const s = stats.strengths.map((t) => t.tag).join(', ');
  const w = stats.weaknesses.map((t) => t.tag).join(', ');
  const parts = [];
  if (stats.solved > 0) {
    parts.push(
      ar
        ? `حللنا ${stats.submissionsAnalyzed} submission من آخر محاولاتك لـ ${handle}: حليت ${stats.solved} مسألة مختلفة، ونسبة الحل من أول محاولة ${stats.firstTryAcRate}%.`
        : `Analyzed ${stats.submissionsAnalyzed} recent submissions for ${handle}: ${stats.solved} distinct problems solved with a first-try AC rate of ${stats.firstTryAcRate}%.`
    );
  } else {
    parts.push(
      ar
        ? `حللنا ${stats.submissionsAnalyzed} submission لـ ${handle}. لسه مفيش مسألة اتحلت في الفترة دي، فالتحليل مبني على المحاولات اللي فشلت بس.`
        : `Analyzed ${stats.submissionsAnalyzed} recent submissions for ${handle}. No accepted problems yet in this window, so diagnostics are based on failed attempts only.`
    );
  }
  if (s) {
    parts.push(
      ar ? `أقوى التاجات عندك بنسبة الحل: ${s}.` : `Strongest areas by solve rate: ${s}.`
    );
  }
  if (w) {
    parts.push(ar ? `أضعف التاجات عندك بنسبة الحل: ${w}.` : `Weakest areas by solve rate: ${w}.`);
  }
  if ((stats.verdictCounts.TIME_LIMIT_EXCEEDED || 0) > (stats.verdictCounts.WRONG_ANSWER || 0)) {
    parts.push(
      ar
        ? 'أغلب أخطائك Time Limit، يعني المشكلة في الـ complexity أو ثوابت الكود مش في صحة الحل.'
        : 'Time limit errors dominate the failure profile, suggesting complexity or constant-factor issues rather than correctness.'
    );
  } else if ((stats.verdictCounts.WRONG_ANSWER || 0) > 0) {
    parts.push(
      ar
        ? 'أغلب أخطائك Wrong Answer، يعني محتاج تشتغل على الحالات الطرفية واختبار الكود قبل ما تبعته.'
        : 'Wrong answers dominate the failure profile, suggesting edge-case handling and test design need attention.'
    );
  }
  return parts.join(' ');
}

export function buildRecommendations(stats, lang = 'en') {
  const ar = lang === 'ar';
  const recs = [];
  const weakest = stats.weaknesses.slice(0, 2);
  const strongest = stats.strengths.slice(0, 1);
  const low = Math.max(800, (stats.avgSolvedRating || 1200) - 100);
  const high = (stats.avgSolvedRating || 1200) + 200;
  weakest.forEach((t, i) => {
    recs.push({
      id: `0${i + 1}`,
      title: ar ? `تدريب مركّز: ${t.tag}` : `${t.tag.toUpperCase()} DRILL`,
      focus: ar ? 'تدريب موجّه' : 'TARGETED PRACTICE',
      body: ar
        ? `حل ١٠ مسائل تاجها "${t.tag}" بين rating ${low} و${high}. نسبة الحل بتاعتك في التاج ده دلوقتي ${t.acRate}% من ${t.attempted} مسألة جربتها.`
        : `Solve 10 "${t.tag}" problems rated between ${low} and ${high}. Current solve rate in this area is ${t.acRate}% over ${t.attempted} attempted problems.`,
      meta: ar ? 'الهدف: ١٠ مسائل' : 'TARGET: 10 PROBLEMS',
    });
  });
  strongest.forEach((t, i) => {
    recs.push({
      id: `0${weakest.length + i + 1}`,
      title: ar ? `وسّع قوتك: ${t.tag}` : `${t.tag.toUpperCase()} LEVERAGE`,
      focus: ar ? 'توسيع نقطة القوة' : 'STRENGTH EXTENSION',
      body: ar
        ? `أقوى تاج عندك هو "${t.tag}" (نسبة حل ${t.acRate}%). كبّرها بمسائل أعلى من مستواك بـ ٣٠٠ rating كده عشان تتحول لنقط مضمونة في الكونتست.`
        : `Your strongest area is "${t.tag}" (${t.acRate}% solve rate). Push it further with higher-rated problems (+300 above your comfort rating) to convert it into reliable contest points.`,
      meta: ar ? 'الهدف: +٣٠٠ rating' : 'TARGET: +300 RATING BAND',
    });
  });
  recs.push({
    id: `0${recs.length + 1}`,
    title: ar ? 'إدارة وقت الكونتست' : 'CONTEST PACING',
    focus: ar ? 'انضباط تكتيكي' : 'TACTICAL DISCIPLINE',
    body: ar
      ? `نسبة الحل من أول محاولة عندك ${stats.firstTryAcRate}%. اتدرب على virtual contests بوقت محدد، وبقاعدة ٢٥ دقيقة: لو المسألة قفلت معاك ٢٥ دقيقة سيبها وارجع لها بعدين.`
      : `Overall first-try AC rate is ${stats.firstTryAcRate}%. Practice time-boxed virtual contests with a strict 25-minute switch rule: if a problem resists after 25 minutes, move on and return later.`,
    meta: ar ? 'التكرار: مرة أو مرتين في الأسبوع' : 'FREQUENCY: 1-2x / WEEK',
  });
  return recs;
}
