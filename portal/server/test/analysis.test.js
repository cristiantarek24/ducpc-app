// Tests for the pure functions in analysis.js.
// Run with: npm test   (node --test, no extra dependency)

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStats,
  computeUpsolving,
  computeTagStats,
  computeActivity,
  buildAnalysisSummary,
  buildRecommendations,
  verdictLabel,
  problemUrl,
} from '../analysis.js';

let counter = 0;

function sub(verdict, problem = {}, extra = {}) {
  counter += 1;
  return {
    id: counter,
    creationTimeSeconds: 1_700_000_000 + counter,
    verdict,
    passedTestCount: 0,
    problem: { contestId: 100, index: 'A', name: 'Test Problem', tags: ['math'], ...problem },
    ...extra,
  };
}

test('a problem with only wrong answers is attempted, never solved, and stays in the queue', () => {
  const submissions = [
    sub('WRONG_ANSWER', { rating: 1200 }),
    sub('WRONG_ANSWER', { rating: 1200 }, { passedTestCount: 4 }),
  ];
  const stats = computeStats(submissions);

  assert.equal(stats.attempted, 1);
  assert.equal(stats.solved, 0);
  assert.equal(stats.firstTryAcRate, 0);
  assert.equal(stats.acSubmissionRate, 0);
  assert.equal(stats.avgSolvedRating, null);
  assert.deepEqual(stats.solvedKeys, []);
  assert.equal(stats.verdictCounts.WRONG_ANSWER, 2);

  const queue = computeUpsolving(submissions);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].status, 'PENDING');
  assert.equal(queue[0].lastVerdict, 'WA');
  assert.equal(queue[0].attempts, 2);
  assert.equal(queue[0].rating, 1200);
});

test('an accepted problem is solved, counts as first-try, and leaves the queue', () => {
  const submissions = [sub('OK', { rating: 1300, tags: ['math', 'greedy'] })];
  const stats = computeStats(submissions);

  assert.equal(stats.solved, 1);
  assert.equal(stats.attempted, 1);
  assert.equal(stats.firstTryAcRate, 100);
  assert.equal(stats.acSubmissionRate, 100);
  assert.equal(stats.avgSolvedRating, 1300);
  assert.deepEqual(computeUpsolving(submissions), []);

  const tags = computeTagStats(submissions);
  assert.deepEqual(tags.map((t) => t.tag).sort(), ['greedy', 'math']);
  assert.equal(tags[0].solved, 1);
  assert.equal(tags[0].acRate, 100);
});

test('a problem with only compilation errors is attempted but never enters the queue', () => {
  const submissions = [sub('COMPILATION_ERROR', { rating: 900 })];
  const stats = computeStats(submissions);

  assert.equal(stats.attempted, 1);
  assert.equal(stats.solved, 0);
  assert.equal(stats.verdictCounts.COMPILATION_ERROR, 1);
  assert.deepEqual(computeUpsolving(submissions), []);
});

test('solving after a failure keeps the problem out of the queue but costs the first-try rate', () => {
  const submissions = [
    sub('WRONG_ANSWER', { rating: 1200 }),
    sub('OK', { rating: 1200 }),
  ];
  const stats = computeStats(submissions);

  assert.equal(stats.solved, 1);
  assert.equal(stats.firstTryAcRate, 0);
  assert.equal(stats.acSubmissionRate, 50);
  assert.deepEqual(computeUpsolving(submissions), []);
});

test('a solved problem without a rating leaves the average rating empty and keeps recommendations readable', () => {
  const submissions = [
    sub('OK', { contestId: 101, index: 'A', rating: undefined, tags: ['implementation'] }),
    sub('WRONG_ANSWER', { contestId: 102, index: 'B', rating: 1400, tags: ['math'] }),
    sub('WRONG_ANSWER', { contestId: 103, index: 'C', rating: 1400, tags: ['math'] }),
    sub('WRONG_ANSWER', { contestId: 104, index: 'D', rating: 1400, tags: ['math'] }),
  ];
  const stats = computeStats(submissions);

  assert.equal(stats.solved, 1);
  assert.equal(stats.avgSolvedRating, null);
  assert.equal(stats.weaknesses[0].tag, 'math');

  const recs = buildRecommendations(stats);
  assert.ok(recs.some((r) => r.body.includes('between 1100 and 1400')), 'falls back to the 1200 band');
  for (const rec of recs) {
    assert.ok(!rec.body.includes('NaN'), `no NaN in: ${rec.body}`);
    assert.ok(!rec.body.includes('undefined'), `no undefined in: ${rec.body}`);
  }
});

test('no submissions produces empty stats and an honest summary', () => {
  const stats = computeStats([]);

  assert.equal(stats.submissionsAnalyzed, 0);
  assert.equal(stats.solved, 0);
  assert.equal(stats.attempted, 0);
  assert.equal(stats.firstTryAcRate, 0);
  assert.equal(stats.avgSolvedRating, null);
  assert.deepEqual(stats.strengths, []);
  assert.deepEqual(stats.weaknesses, []);
  assert.deepEqual(computeUpsolving([]), []);
  assert.deepEqual(computeTagStats([]), []);

  const summary = buildAnalysisSummary(stats, 'newbie');
  assert.match(summary, /no submissions for newbie yet/);
  assert.doesNotMatch(summary, /undefined|NaN/);
});

test('the summary names the dominant failure mode', () => {
  const tleHeavy = computeStats([
    sub('TIME_LIMIT_EXCEEDED', { contestId: 201, index: 'A' }),
    sub('TIME_LIMIT_EXCEEDED', { contestId: 202, index: 'A' }),
    sub('WRONG_ANSWER', { contestId: 203, index: 'A' }),
  ]);
  assert.match(buildAnalysisSummary(tleHeavy, 'someone'), /Time limit errors dominate/);

  const waHeavy = computeStats([
    sub('WRONG_ANSWER', { contestId: 301, index: 'A' }),
    sub('WRONG_ANSWER', { contestId: 302, index: 'A' }),
    sub('TIME_LIMIT_EXCEEDED', { contestId: 303, index: 'A' }),
  ]);
  assert.match(buildAnalysisSummary(waHeavy, 'someone'), /Wrong answers dominate/);
});

test('recent activity keeps the API order and links every problem to Codeforces', () => {
  const submissions = [
    sub('OK', { contestId: 500, index: 'B', rating: 1500 }, { timeConsumedMillis: 31, memoryConsumedBytes: 2_097_152 }),
    sub('WRONG_ANSWER', { contestId: 501, index: 'A', rating: 800 }, { timeConsumedMillis: 15, memoryConsumedBytes: 1_048_576 }),
  ];
  const activity = computeActivity(submissions, 1);

  assert.equal(activity.length, 1);
  assert.equal(activity[0].contest, undefined);
  assert.equal(activity[0].problem, 'B. Test Problem');
  assert.equal(activity[0].verdict, 'AC');
  assert.equal(activity[0].url, 'https://codeforces.com/problemset/problem/500/B');
  assert.equal(problemUrl({ contestId: 999999, index: 'A' }), 'https://codeforces.com/gym/999999/problem/A');
  assert.equal(verdictLabel('PRESENTATION_ERROR'), 'PE');
  assert.equal(verdictLabel('SOMETHING_NEW'), 'SOMETHING_NEW');
});

test('tags are ranked by how often they were attempted', () => {
  const tags = computeTagStats([
    sub('OK', { contestId: 601, index: 'A', tags: ['greedy'] }),
    sub('OK', { contestId: 602, index: 'A', tags: ['dp'] }),
    sub('WRONG_ANSWER', { contestId: 603, index: 'A', tags: ['dp'] }),
    sub('WRONG_ANSWER', { contestId: 604, index: 'A', tags: ['dp'] }),
  ]);

  assert.equal(tags[0].tag, 'dp');
  assert.equal(tags[0].attempted, 3);
  assert.equal(tags[0].solved, 1);
  assert.equal(tags[0].acRate, 33);
  assert.equal(tags[1].tag, 'greedy');
});
