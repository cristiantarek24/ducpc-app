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

export function verdictLabel(v) {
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

export function computeStats(submissions) {
  const groups = groupByProblem(submissions);
  const solvedKeys = new Set();
  let firstTrySolved = 0;
  const verdictCounts = {};
  const tagStats = new Map(); // tag -> {attempted, solved}
  const ratedSolved = [];

  for (const [key, g] of groups) {
    const ok = g.submissions.some((s) => s.verdict === 'OK');
    const firstOk = g.submissions[0] && g.submissions[0].verdict === 'OK';
    for (const s of g.submissions) {
      verdictCounts[s.verdict] = (verdictCounts[s.verdict] || 0) + 1;
    }
    const tags = g.problem.tags || [];
    for (const t of tags) {
      if (!tagStats.has(t)) tagStats.set(t, { tag: t, attempted: 0, solved: 0 });
      tagStats.get(t).attempted += 1;
      if (ok) tagStats.get(t).solved += 1;
    }
    if (ok) {
      solvedKeys.add(key);
      if (firstOk) firstTrySolved += 1;
      if (g.problem.rating) ratedSolved.push(g.problem.rating);
    }
  }

  const solved = solvedKeys.size;
  const attempted = groups.size;

  const tags = [...tagStats.values()].map((t) => ({
    ...t,
    acRate: t.attempted ? Math.round((t.solved / t.attempted) * 100) : 0,
  }));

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

export function computeUpsolving(submissions) {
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
      lastVerdict: verdictLabel(last.verdict),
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

export function computeActivity(submissions, limit = 8) {
  return submissions.slice(0, limit).map((s) => ({
    id: s.id,
    timeSeconds: s.creationTimeSeconds,
    problem: `${s.problem.index}. ${s.problem.name}`,
    rating: s.problem.rating || null,
    verdict: verdictLabel(s.verdict),
    verdictRaw: s.verdict,
    passedTests: s.passedTestCount,
    timeMs: s.timeConsumedMillis,
    memoryBytes: s.memoryConsumedBytes,
    language: s.programmingLanguage,
    url: problemUrl(s.problem),
  }));
}

const TOPIC_LABELS = {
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
      if (!cov.has(label)) cov.set(label, { topic: label, attempted: 0, solved: 0 });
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

export function buildAnalysisSummary(stats, handle) {
  const s = stats.strengths.map((t) => t.tag).join(', ');
  const w = stats.weaknesses.map((t) => t.tag).join(', ');
  const parts = [];
  if (stats.solved > 0) {
    parts.push(
      `Analyzed ${stats.submissionsAnalyzed} recent submissions for ${handle}: ${stats.solved} distinct problems solved with a first-try AC rate of ${stats.firstTryAcRate}%.`
    );
  } else {
    parts.push(
      `Analyzed ${stats.submissionsAnalyzed} recent submissions for ${handle}. No accepted problems yet in this window, so diagnostics are based on failed attempts only.`
    );
  }
  if (s) parts.push(`Strongest areas by solve rate: ${s}.`);
  if (w) parts.push(`Weakest areas by solve rate: ${w}.`);
  if ((stats.verdictCounts.TIME_LIMIT_EXCEEDED || 0) > (stats.verdictCounts.WRONG_ANSWER || 0)) {
    parts.push('Time limit errors dominate the failure profile, suggesting complexity or constant-factor issues rather than correctness.');
  } else if ((stats.verdictCounts.WRONG_ANSWER || 0) > 0) {
    parts.push('Wrong answers dominate the failure profile, suggesting edge-case handling and test design need attention.');
  }
  return parts.join(' ');
}

export function buildRecommendations(stats) {
  const recs = [];
  const weakest = stats.weaknesses.slice(0, 2);
  const strongest = stats.strengths.slice(0, 1);
  weakest.forEach((t, i) => {
    recs.push({
      id: `0${i + 1}`,
      title: `${t.tag.toUpperCase()} DRILL`,
      focus: 'TARGETED PRACTICE',
      body: `Solve 10 "${t.tag}" problems rated between ${Math.max(800, (stats.avgSolvedRating || 1200) - 100)} and ${(stats.avgSolvedRating || 1200) + 200}. Current solve rate in this area is ${t.acRate}% over ${t.attempted} attempted problems.`,
      meta: 'TARGET: 10 PROBLEMS',
    });
  });
  strongest.forEach((t, i) => {
    recs.push({
      id: `0${weakest.length + i + 1}`,
      title: `${t.tag.toUpperCase()} LEVERAGE`,
      focus: 'STRENGTH EXTENSION',
      body: `Your strongest area is "${t.tag}" (${t.acRate}% solve rate). Push it further with higher-rated problems (+300 above your comfort rating) to convert it into reliable contest points.`,
      meta: 'TARGET: +300 RATING BAND',
    });
  });
  recs.push({
    id: `0${recs.length + 1}`,
    title: 'CONTEST PACING',
    focus: 'TACTICAL DISCIPLINE',
    body: `Overall first-try AC rate is ${stats.firstTryAcRate}%. Practice time-boxed virtual contests with a strict 25-minute switch rule: if a problem resists after 25 minutes, move on and return later.`,
    meta: 'FREQUENCY: 1-2x / WEEK',
  });
  return recs;
}
