// 16-week training curriculum for the 2024-2025 cycle.
// Each week lists representative Codeforces problems; progress is computed by
// intersecting these problems with the member's solved set.

export const PHASES = [
  { id: 'foundation', label: 'Foundation', weeks: [1, 4] },
  { id: 'core', label: 'Core Algorithms', weeks: [5, 10] },
  { id: 'advanced', label: 'Advanced & Regionals', weeks: [11, 16] },
];

export const WEEKS = [
  {
    week: 1,
    phase: 'foundation',
    title: 'Complexity Analysis & STL Basics',
    description:
      'Big-O estimation, time/memory limits, vectors, sets, maps, and sorting with custom comparators.',
    reading: ['CP Handbook Ch. 1-4', 'STL reference: vector, set, map'],
    problems: [
      { contestId: 4, index: 'A', name: 'Watermelon', rating: 800 },
      { contestId: 71, index: 'A', name: 'Way Too Long Words', rating: 800 },
      { contestId: 231, index: 'A', name: 'Team', rating: 800 },
      { contestId: 158, index: 'A', name: 'Next Round', rating: 800 },
      { contestId: 282, index: 'A', name: 'Bit++', rating: 800 },
    ],
  },
  {
    week: 2,
    phase: 'foundation',
    title: 'Implementation & Strings',
    description:
      'Careful simulation, string manipulation, edge-case discipline, and reading problem statements precisely.',
    reading: ['CP Handbook Ch. 5', 'Codeforces implementation tag archive'],
    problems: [
      { contestId: 112, index: 'A', name: 'Petya and Strings', rating: 800 },
      { contestId: 339, index: 'A', name: 'Helpful Maths', rating: 800 },
      { contestId: 281, index: 'A', name: 'Word Capitalization', rating: 800 },
      { contestId: 59, index: 'A', name: 'Word', rating: 800 },
      { contestId: 236, index: 'A', name: 'Boy or Girl', rating: 800 },
    ],
  },
  {
    week: 3,
    phase: 'foundation',
    title: 'Binary Search & Two Pointers',
    description:
      'Monotonic predicates, lower/upper bound, searching on the answer, and sliding window techniques.',
    reading: ['CP Handbook Ch. 8', 'USACO Guide: Binary Search'],
    problems: [
      { contestId: 706, index: 'B', name: 'Interesting drink', rating: 1100 },
      { contestId: 279, index: 'B', name: 'Books', rating: 1400 },
      { contestId: 492, index: 'B', name: 'Vanya and Lanterns', rating: 1200 },
      { contestId: 474, index: 'B', name: 'Worms', rating: 1200 },
      { contestId: 313, index: 'B', name: 'Ilya and Queries', rating: 1100 },
    ],
  },
  {
    week: 4,
    phase: 'foundation',
    title: 'Greedy Strategies & Sorting',
    description:
      'Exchange arguments, greedy choice proofs, scheduling problems, and when greedy fails.',
    reading: ['CP Handbook Ch. 6', 'USACO Guide: Greedy with Sorting'],
    problems: [
      { contestId: 337, index: 'A', name: 'Puzzles', rating: 900 },
      { contestId: 479, index: 'A', name: 'Expression', rating: 1000 },
      { contestId: 580, index: 'A', name: 'Kefa and First Steps', rating: 900 },
      { contestId: 230, index: 'A', name: 'Dragons', rating: 1000 },
      { contestId: 510, index: 'A', name: 'Fox And Snake', rating: 800 },
    ],
  },
  {
    week: 5,
    phase: 'core',
    title: 'Number Theory I - Primes, GCD, Modular Arithmetic',
    description:
      'Sieve of Eratosthenes, Euclidean algorithm, modular inverse, and Fermat little theorem.',
    reading: ['CP Handbook Ch. 21', 'CP-Algorithms: Algebra section'],
    problems: [
      { contestId: 26, index: 'A', name: 'Almost Prime', rating: 900 },
      { contestId: 122, index: 'A', name: 'Lucky Division', rating: 1000 },
      { contestId: 230, index: 'B', name: 'T-primes', rating: 1300 },
      { contestId: 460, index: 'A', name: 'Vasya and Socks', rating: 900 },
      { contestId: 271, index: 'A', name: 'Beautiful Year', rating: 800 },
    ],
  },
  {
    week: 6,
    phase: 'core',
    title: 'Graph Theory I - DFS, BFS, Topological Sort',
    description:
      'Fundamental traversals, connected components, cycle detection, bipartite checks, and canonical ordering.',
    reading: ['CSES Graph section intro', 'CP-Algorithms: DFS applications'],
    problems: [
      { contestId: 115, index: 'A', name: 'Party', rating: 1200 },
      { contestId: 977, index: 'E', name: 'Cyclic Components', rating: 1500 },
      { contestId: 510, index: 'B', name: 'Fox And Two Dots', rating: 1500 },
      { contestId: 862, index: 'B', name: 'Mahmoud and Ehab and the bipartiteness', rating: 1300 },
      { contestId: 1033, index: 'A', name: 'King Escape', rating: 1000 },
    ],
  },
  {
    week: 7,
    phase: 'core',
    title: 'Shortest Paths - Dijkstra, Bellman-Ford, Floyd-Warshall',
    description:
      'Single-source non-negative paths via priority queue, negative cycles, and all-pairs shortest paths.',
    reading: ['CP Handbook Ch. 12-13', 'CP-Algorithms: Dijkstra & variants'],
    problems: [
      { contestId: 20, index: 'C', name: 'Dijkstra?', rating: 1900 },
      { contestId: 601, index: 'A', name: 'The Two Routes', rating: 1600 },
      { contestId: 295, index: 'B', name: 'Greg and Graph', rating: 1700 },
      { contestId: 475, index: 'B', name: 'Strongly Connected City', rating: 1400 },
    ],
  },
  {
    week: 8,
    phase: 'core',
    title: 'Dynamic Programming Foundations - 1D/2D DP, Knapsack, LIS',
    description:
      'Optimal substructure, overlapping subproblems, 0-1 and unbounded knapsack, and LIS in O(n log n).',
    reading: ['CP Handbook Ch. 7', 'CSES DP section'],
    problems: [
      { contestId: 455, index: 'A', name: 'Boredom', rating: 1500 },
      { contestId: 189, index: 'A', name: 'Cut Ribbon', rating: 1300 },
      { contestId: 698, index: 'A', name: 'Vacations', rating: 1400 },
      { contestId: 996, index: 'A', name: 'Hit the Lottery', rating: 800 },
      { contestId: 414, index: 'B', name: 'Mashmokh and ACM', rating: 1400 },
    ],
  },
  {
    week: 9,
    phase: 'core',
    title: 'Trees - LCA, Binary Lifting, Subtree Queries',
    description:
      'Lowest common ancestor via binary lifting, Euler tour flattening, and path queries.',
    reading: ['CP Handbook Ch. 18', 'CP-Algorithms: LCA'],
    problems: [
      { contestId: 580, index: 'C', name: 'Kefa and Park', rating: 1500 },
      { contestId: 208, index: 'E', name: 'Blood Cousins', rating: 2100 },
      { contestId: 682, index: 'C', name: 'Alyona and the Tree', rating: 1700 },
      { contestId: 902, index: 'B', name: 'Coloring a Tree', rating: 1300 },
    ],
  },
  {
    week: 10,
    phase: 'core',
    title: 'Number Theory II & Combinatorics',
    description:
      'Linear sieve, extended Euclidean algorithm, combinations with precomputed factorials, and Lucas theorem.',
    reading: ['CP-Algorithms: Combinatorics', 'CP Handbook Ch. 22'],
    problems: [
      { contestId: 776, index: 'B', name: 'Sherlock and his girlfriend', rating: 1200 },
      { contestId: 553, index: 'A', name: 'Kyoya and Colored Balls', rating: 1700 },
      { contestId: 1420, index: 'B', name: 'Rock and Lever', rating: 1200 },
      { contestId: 1485, index: 'A', name: 'Add and Divide', rating: 1000 },
    ],
  },
  {
    week: 11,
    phase: 'advanced',
    title: 'Segment Trees & Range Structures',
    description:
      'Point/range updates, lazy propagation, and persistent variants for contest-grade range queries.',
    reading: ['CP-Algorithms: Segment Tree', 'CP Handbook Ch. 9'],
    problems: [
      { contestId: 339, index: 'D', name: 'Xenia and Bit Operations', rating: 1700 },
      { contestId: 1234, index: 'D', name: 'Distinct Characters Queries', rating: 1600 },
      { contestId: 380, index: 'C', name: 'Sereja and Brackets', rating: 2000 },
    ],
  },
  {
    week: 12,
    phase: 'advanced',
    title: 'Advanced DP - Bitmask & Tree DP',
    description:
      'Subset state compression, travelling-salesman style masks, and rerooting techniques on trees.',
    reading: ['CP Handbook Ch. 10', 'USACO Guide: Bitmask DP'],
    problems: [
      { contestId: 580, index: 'D', name: 'Kefa and Dishes', rating: 1800 },
      { contestId: 1525, index: 'D', name: 'Armchairs', rating: 1800 },
      { contestId: 1082, index: 'G', name: 'Petya and Graph', rating: 2400 },
    ],
  },
  {
    week: 13,
    phase: 'advanced',
    title: 'Flows & Matching',
    description:
      'Max-flow min-cut modeling, bipartite matching via Hopcroft-Karp, and reduction patterns.',
    reading: ['CP-Algorithms: Flows', 'CP Handbook Ch. 20'],
    problems: [
      { contestId: 863, index: 'F', name: 'Almost Permutation', rating: 2300 },
      { contestId: 237, index: 'E', name: 'Build String', rating: 2100 },
    ],
  },
  {
    week: 14,
    phase: 'advanced',
    title: 'String Algorithms - KMP, Z-function, Hashing',
    description:
      'Prefix functions, rolling hashes, and pattern matching under contest constraints.',
    reading: ['CP-Algorithms: String section', 'CP Handbook Ch. 26'],
    problems: [
      { contestId: 126, index: 'B', name: 'Password', rating: 1700 },
      { contestId: 432, index: 'D', name: 'Prefixes and Suffixes', rating: 1900 },
      { contestId: 471, index: 'D', name: 'MUH and Cube Walls', rating: 1800 },
    ],
  },
  {
    week: 15,
    phase: 'advanced',
    title: 'Geometry & Sweep Line',
    description:
      'Vectors, cross products, convex hull, and sweep-line event processing.',
    reading: ['CP Handbook Ch. 29', 'CP-Algorithms: Geometry'],
    problems: [
      { contestId: 1, index: 'C', name: 'Ancient Berland Circus', rating: 2100 },
      { contestId: 2, index: 'C', name: 'Commentator problem', rating: 2100 },
      { contestId: 166, index: 'B', name: 'Polygons', rating: 1500 },
    ],
  },
  {
    week: 16,
    phase: 'advanced',
    title: 'Regional Simulation & Contest Strategy',
    description:
      'Full 5-hour team simulations under regional rules, strategy review, and editorial deep-dives.',
    reading: ['Regional Qualification Handbook', 'Past ECPC problem archives'],
    problems: [],
  },
];

export function computeRoadmap(solvedKeys) {
  const solved = new Set(solvedKeys || []);
  let totalProblems = 0;
  let totalSolved = 0;
  const weeks = WEEKS.map((w) => {
    const problems = w.problems.map((p) => {
      const key = `${p.contestId}:${p.index}`;
      return {
        ...p,
        key,
        solved: solved.has(key),
        url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
      };
    });
    const solvedCount = problems.filter((p) => p.solved).length;
    totalProblems += problems.length;
    totalSolved += solvedCount;
    let status = 'UPCOMING';
    if (problems.length > 0 && solvedCount === problems.length) status = 'COMPLETED';
    else if (solvedCount > 0) status = 'IN_PROGRESS';
    return { ...w, problems, solvedCount, totalCount: problems.length, status };
  });
  // The first week that is not fully completed is the current one
  const current = weeks.find((w) => w.status !== 'COMPLETED');
  return {
    phases: PHASES,
    weeks,
    totalProblems,
    totalSolved,
    currentWeek: current ? current.week : null,
  };
}
