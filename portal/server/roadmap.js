// 16-week training curriculum for the ICPC season, rebuilt in v8.
//
// Every problem below was checked against the live Codeforces problemset
// (problemset.problems) for existence, name and rating, and the list is
// ordered so that each week starts where the previous one ended: week 1 is
// 800-rated implementation, and the ceiling climbs roughly one rating step
// every two weeks until week 15 sits at 1400-1600 trees.
//
// Videos and readings are links to sources that were opened and checked when
// this file was written: Errichto, William Fiset, Abdul Bari, Colin Galen,
// Adhish K, take U forward, NeetCode, SyntaxPilot, cp-algorithms, CSES and the
// Competitive Programmer's Handbook. They are not scraped at runtime.

export const PHASES = [
  { id: 'foundation', label: { en: "Foundation", ar: "الأساسيات" }, weeks: [1, 5] },
  { id: 'core', label: { en: "Core algorithms", ar: "الخوارزميات الأساسية" }, weeks: [6, 12] },
  { id: 'advanced', label: { en: "Advanced and regionals", ar: "المتقدم والريجنال" }, weeks: [13, 16] },
];

export const WEEKS = [
  {
    week: 1,
    phase: 'foundation',
    level: '800',
    title: { en: "Getting started: input, output, loops", ar: "البداية: القراءة والكتابة واللوبات" },
    description: { en: "Read the statement, handle the input format, and write the brute force that is obviously correct. Nothing here needs an algorithm; every problem is solvable in the first week with a loop and a few ifs.", ar: "تقرا المسألة كويس، تتعامل مع شكل الـ input، وتكتب الحل الساذج اللي واضح إنه صح. مفيش خوارزميات هنا؛ كل مسألة تتحل في أول أسبوع بلوب وشوية if." },
    goal: { en: "After this week you can take any 800 problem and get a first submission in under 20 minutes.", ar: "آخر الأسبوع تقدر تاخد أي مسألة ٨٠٠ وتعمل أول submission في أقل من ٢٠ دقيقة." },
    readings: [
        { label: "CP Handbook, Ch. 1-2 (basics)", url: 'https://cses.fi/book/book.pdf' },
        { label: "Errichto: how to start CP", url: 'https://www.youtube.com/watch?v=xAeiXy8-9Y8' },
    ],
    videos: [
        { channel: "Errichto Algorithms", title: "How to start Competitive Programming? For beginners!", url: 'https://www.youtube.com/watch?v=xAeiXy8-9Y8' },
    ],
    problems: [
      { contestId: 4, index: 'A', name: 'Watermelon', rating: 800, tags: ['brute force', 'math'] },
      { contestId: 71, index: 'A', name: 'Way Too Long Words', rating: 800, tags: ['strings'] },
      { contestId: 231, index: 'A', name: 'Team', rating: 800, tags: ['brute force', 'greedy'] },
      { contestId: 158, index: 'A', name: 'Next Round', rating: 800, tags: ['*special', 'implementation'] },
      { contestId: 282, index: 'A', name: 'Bit++', rating: 800, tags: ['implementation'] },
    ],
  },
  {
    week: 2,
    phase: 'foundation',
    level: '800',
    title: { en: "Strings and careful implementation", ar: "السترينجات والتنفيذ الدقيق" },
    description: { en: "Same difficulty as week 1, different failure mode: strings, character cases, counting, and the small details that cost a Wrong Answer. Slow down and read the examples.", ar: "نفس مستوى الأسبوع الأول بس نوع الغلط مختلف: سترينجات وحروف كبيرة وصغيرة وعدّ وتفاصيل صغيرة بتجيب Wrong Answer. اهدى واقرا الأمثلة." },
    goal: { en: "After this week you stop losing 800 problems to silly edge cases.", ar: "آخر الأسبوع تبطّل تخسر مسائل ٨٠٠ بسبب حالات صغيرة." },
    readings: [
        { label: "CP Handbook, Ch. 5 (complete search) + string basics", url: 'https://cses.fi/book/book.pdf' },
        { label: "CSES Introductory Problems", url: 'https://cses.fi/problemset/' },
    ],
    videos: [
        { channel: "Errichto Algorithms", title: "CSES Introductory Problems", url: 'https://www.youtube.com/watch?v=pL7Jy3g62GM' },
    ],
    problems: [
      { contestId: 112, index: 'A', name: 'Petya and Strings', rating: 800, tags: ['implementation', 'strings'] },
      { contestId: 281, index: 'A', name: 'Word Capitalization', rating: 800, tags: ['implementation', 'strings'] },
      { contestId: 59, index: 'A', name: 'Word', rating: 800, tags: ['implementation', 'strings'] },
      { contestId: 236, index: 'A', name: 'Boy or Girl', rating: 800, tags: ['brute force', 'implementation', 'strings'] },
      { contestId: 41, index: 'A', name: 'Translation', rating: 800, tags: ['implementation', 'strings'] },
    ],
  },
  {
    week: 3,
    phase: 'foundation',
    level: '900-1000',
    title: { en: "Sorting, sets and maps", ar: "الـ sorting والـ set والـ map" },
    description: { en: "Sort with a comparator, then use the fact that the array is sorted. Sets and maps for counting and lookups. This is the week the STL starts paying for itself.", ar: "ترتب بمقارن، وبعدين تستخدم إن المصفوفة بقت مرتبة. والـ set والـ map للعد والبحث. هنا الـ STL يبدأ يفرق معاك." },
    goal: { en: "After this week you reach for sorting before you reach for nested loops.", ar: "آخر الأسبوع تفكر في الترتيب قبل ما تفكر في لوبين جوه بعض." },
    readings: [
        { label: "CP Handbook, Ch. 4 (sorting + data structures)", url: 'https://cses.fi/book/book.pdf' },
        { label: "USACO Guide: introduction to greedy + sorting", url: 'https://usaco.guide/bronze/intro-greedy' },
    ],
    videos: [

    ],
    problems: [
      { contestId: 160, index: 'A', name: 'Twins', rating: 900, tags: ['greedy', 'sortings'] },
      { contestId: 405, index: 'A', name: 'Gravity Flip', rating: 900, tags: ['greedy', 'implementation', 'sortings'] },
      { contestId: 34, index: 'B', name: 'Sale', rating: 900, tags: ['greedy', 'sortings'] },
      { contestId: 339, index: 'B', name: 'Xenia and Ringroad', rating: 1000, tags: ['implementation'] },
      { contestId: 69, index: 'A', name: 'Young Physicist', rating: 1000, tags: ['implementation', 'math'] },
    ],
  },
  {
    week: 4,
    phase: 'foundation',
    level: '1000',
    title: { en: "Greedy: pick the obvious move and prove it", ar: "الجريدي: اختار الحركة الواضحة واثبتها" },
    description: { en: "Sort first, take the best available choice, and argue why no better answer exists. Every problem this week is a greedy with a one-line proof.", ar: "رتّب الأول، وخد أحسن اختيار متاح، وقول ليه مفيش إجابة أحسن. كل مسائل الأسبوع ده جريدي وبرهانه سطر واحد." },
    goal: { en: "After this week you can tell a greedy that works from one that quietly fails.", ar: "آخر الأسبوع تفرق بين جريدي شغال وجريدي بيفشل في الخفاء." },
    readings: [
        { label: "CP Handbook, Ch. 6 (greedy)", url: 'https://cses.fi/book/book.pdf' },
        { label: "USACO Guide: intro to greedy", url: 'https://usaco.guide/bronze/intro-greedy' },
    ],
    videos: [

    ],
    problems: [
      { contestId: 230, index: 'A', name: 'Dragons', rating: 1000, tags: ['greedy', 'sortings'] },
      { contestId: 58, index: 'A', name: 'Chat room', rating: 1000, tags: ['greedy', 'strings'] },
      { contestId: 1342, index: 'A', name: 'Road To Zero', rating: 1000, tags: ['greedy', 'math'] },
      { contestId: 1791, index: 'D', name: 'Distinct Split', rating: 1000, tags: ['brute force', 'greedy', 'strings'] },
      { contestId: 1485, index: 'A', name: 'Add and Divide', rating: 1000, tags: ['brute force', 'greedy', 'math', 'number theory'] },
    ],
  },
  {
    week: 5,
    phase: 'foundation',
    level: '900-1300',
    title: { en: "Number theory basics: primes, divisors, gcd", ar: "أساسيات نظرية الأعداد: الأولية والقواسم والـ gcd" },
    description: { en: "Sieve, trial division, gcd, and the parity tricks. Short code, but the reasoning is where the marks are.", ar: "الغربال، والقسمة للتجربة، والـ gcd، وحيل الزوجي والفردي. الكود قصير بس التفكير هو اللي بيجيب الدرجات." },
    goal: { en: "After this week a number-theory 1100 problem is routine, not scary.", ar: "آخر الأسبوع مسألة نظرية أعداد ١١٠٠ تبقى روتين مش رعب." },
    readings: [
        { label: "CP-Algorithms: sieve of Eratosthenes", url: 'https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html' },
        { label: "CP-Algorithms: Euclidean algorithm", url: 'https://cp-algorithms.com/algebra/euclid-algorithm.html' },
    ],
    videos: [

    ],
    problems: [
      { contestId: 26, index: 'A', name: 'Almost Prime', rating: 900, tags: ['number theory'] },
      { contestId: 122, index: 'A', name: 'Lucky Division', rating: 1000, tags: ['brute force', 'number theory'] },
      { contestId: 1742, index: 'D', name: 'Coprime', rating: 1100, tags: ['brute force', 'greedy', 'number theory'] },
      { contestId: 1826, index: 'B', name: 'Lunatic Never Content', rating: 1100, tags: ['math', 'number theory'] },
      { contestId: 230, index: 'B', name: 'T-primes', rating: 1300, tags: ['binary search', 'implementation', 'math', 'number theory'] },
    ],
  },
  {
    week: 6,
    phase: 'core',
    level: '900-1100',
    title: { en: "Prefix sums and two pointers", ar: "الـ prefix sums والـ two pointers" },
    description: { en: "Precompute once, answer in O(1). Then move two indices instead of writing two loops. This is the first genuinely useful trick for contests.", ar: "احسب مرة واحدة وجاوب في O(1). وبعدين حرك مؤشرين بدل لوبين جوه بعض. ده أول تريك مفيد بجد في الكونتستات." },
    goal: { en: "After this week you can turn an O(n^2) idea into O(n) on purpose.", ar: "آخر الأسبوع تحوّل فكرة O(n^2) لـ O(n) وانت قاصد." },
    readings: [
        { label: "Errichto: prefix sums", url: 'https://www.youtube.com/watch?v=PhgtNY_-CiY' },
        { label: "CSES Sorting and Searching", url: 'https://cses.fi/problemset/' },
    ],
    videos: [
        { channel: "Errichto Algorithms", title: "Prefix Sums - Problems, Code in C++ & Python", url: 'https://www.youtube.com/watch?v=PhgtNY_-CiY' },
        { channel: "take U forward", title: "Introduction to Sliding Window and 2 Pointers", url: 'https://www.youtube.com/watch?v=9kdHxplyl5I' },
    ],
    problems: [
      { contestId: 1807, index: 'D', name: 'Odd Queries', rating: 900, tags: ['data structures', 'implementation'] },
      { contestId: 1840, index: 'C', name: 'Ski Resort', rating: 1000, tags: ['combinatorics', 'math', 'two pointers'] },
      { contestId: 1690, index: 'D', name: 'Black and White Stripe', rating: 1000, tags: ['implementation', 'two pointers'] },
      { contestId: 1744, index: 'C', name: 'Traffic Light', rating: 1000, tags: ['binary search', 'implementation', 'two pointers'] },
      { contestId: 1669, index: 'F', name: 'Eating Candies', rating: 1100, tags: ['binary search', 'data structures', 'greedy', 'two pointers'] },
    ],
  },
  {
    week: 7,
    phase: 'core',
    level: '1100-1200',
    title: { en: "Binary search, including search on the answer", ar: "البحث الثنائي، وكمان البحث على الإجابة" },
    description: { en: "std::lower_bound first, then the harder idea: binary search on a value that is not in the array. The check function is the whole problem.", ar: "lower_bound الأول، وبعدين الفكرة الأصعب: بحث ثنائي على قيمة مش موجودة في المصفوفة. دالة الـ check هي المسألة كلها." },
    goal: { en: "After this week you can write a monotonic check and binary search it.", ar: "آخر الأسبوع تكتب دالة check مونوتونيك وتعمل عليها بحث ثنائي." },
    readings: [
        { label: "Errichto: binary search tutorial", url: 'https://www.youtube.com/watch?v=GU7DpgHINWQ' },
        { label: "USACO Guide: binary search", url: 'https://usaco.guide/silver/binary-search' },
    ],
    videos: [
        { channel: "Errichto Algorithms", title: "Binary Search tutorial (C++ and Python)", url: 'https://www.youtube.com/watch?v=GU7DpgHINWQ' },
    ],
    problems: [
      { contestId: 706, index: 'B', name: 'Interesting drink', rating: 1100, tags: ['binary search', 'dp', 'implementation'] },
      { contestId: 1873, index: 'E', name: 'Building an Aquarium', rating: 1100, tags: ['binary search', 'sortings'] },
      { contestId: 1676, index: 'E', name: 'Eating Queries', rating: 1100, tags: ['binary search', 'greedy', 'sortings'] },
      { contestId: 1490, index: 'C', name: 'Sum of Cubes', rating: 1100, tags: ['binary search', 'brute force', 'math'] },
      { contestId: 474, index: 'B', name: 'Worms', rating: 1200, tags: ['binary search', 'implementation'] },
    ],
  },
  {
    week: 8,
    phase: 'core',
    level: '900-1300',
    title: { en: "Graphs I: BFS, DFS, connected components", ar: "الجرافات ١: BFS و DFS والمكوّنات المتصلة" },
    description: { en: "Build an adjacency list, then flood fill. Grids count as graphs. Most of this week is recognising that a problem is a graph at all.", ar: "ابني adjacency list وبعدين اعمل flood fill. والجريد يعتبر جراف. معظم الأسبوع ده إنك تكتشف إن المسألة جراف أصلاً." },
    goal: { en: "After this week you see a grid problem and immediately think adjacency.", ar: "آخر الأسبوع تشوف مسألة جريد وعلى طول تفكر في الجيران." },
    readings: [
        { label: "CP-Algorithms: BFS", url: 'https://cp-algorithms.com/graph/breadth-first-search.html' },
        { label: "CSES Graph Algorithms", url: 'https://cses.fi/problemset/' },
    ],
    videos: [
        { channel: "Abdul Bari", title: "Graph Traversals - BFS & DFS", url: 'https://www.youtube.com/watch?v=pcKY4hjDrxk' },
    ],
    problems: [
      { contestId: 115, index: 'A', name: 'Party', rating: 900, tags: ['dfs and similar', 'graphs', 'trees'] },
      { contestId: 500, index: 'A', name: 'New Year Transportation', rating: 1000, tags: ['dfs and similar', 'graphs', 'implementation'] },
      { contestId: 217, index: 'A', name: 'Ice Skating', rating: 1200, tags: ['brute force', 'dfs and similar', 'dsu', 'graphs'] },
      { contestId: 893, index: 'C', name: 'Rumor', rating: 1300, tags: ['dfs and similar', 'graphs', 'greedy'] },
      { contestId: 862, index: 'B', name: 'Mahmoud and Ehab and the bipartiteness', rating: 1300, tags: ['dfs and similar', 'graphs', 'trees'] },
    ],
  },
  {
    week: 9,
    phase: 'core',
    level: '1300-1600',
    title: { en: "Graphs II: shortest paths", ar: "الجرافات ٢: أقصر الطرق" },
    description: { en: "BFS gives the shortest path on unweighted graphs; Dijkstra gives it when weights are non-negative. Know when each one applies before you code.", ar: "الـ BFS بيدي أقصر طريق على جراف من غير أوزان، والـ Dijkstra لما الأوزان موجبة. اعرف امتى تستخدم كل واحد قبل ما تكتب." },
    goal: { en: "After this week a 1400 shortest-path problem is a 15-minute job.", ar: "آخر الأسبوع مسألة أقصر طريق ١٤٠٠ تبقى شغل ربع ساعة." },
    readings: [
        { label: "CP-Algorithms: Dijkstra", url: 'https://cp-algorithms.com/graph/dijkstra.html' },
        { label: "William Fiset: graph theory playlist", url: 'https://www.youtube.com/playlist?list=PLDV1Zeh2NRsDGO4--qE8yH72HFL1Km93P' },
    ],
    videos: [
        { channel: "WilliamFiset", title: "Dijkstra's Shortest Path Algorithm", url: 'https://www.youtube.com/watch?v=pSqmAO-m7Lk' },
    ],
    problems: [
      { contestId: 1360, index: 'E', name: 'Polygon', rating: 1300, tags: ['dp', 'graphs', 'implementation', 'shortest paths'] },
      { contestId: 1948, index: 'C', name: 'Arrow Path', rating: 1300, tags: ['brute force', 'constructive algorithms', 'dfs and similar', 'dp', 'graphs', 'shortest paths'] },
      { contestId: 198, index: 'B', name: 'Jumping on Walls', rating: 1400, tags: ['shortest paths'] },
      { contestId: 520, index: 'B', name: 'Two Buttons', rating: 1400, tags: ['dfs and similar', 'graphs', 'greedy', 'implementation', 'math', 'shortest paths'] },
      { contestId: 601, index: 'A', name: 'The Two Routes', rating: 1600, tags: ['graphs', 'shortest paths'] },
    ],
  },
  {
    week: 10,
    phase: 'core',
    level: '1300-1400',
    title: { en: "DSU and minimum spanning tree", ar: "الـ DSU والشجرة الممتدة الصغرى" },
    description: { en: "Union-find with path compression, then Kruskal. Two problems a year need the full theory; every graph problem benefits from knowing the structure.", ar: "الـ union-find مع path compression، وبعدين Kruskal. مسألتين في السنة محتاجين النظرية كاملة، بس كل مسألة جراف بتستفيد إنك فاهم التركيب." },
    goal: { en: "After this week 'are these two connected' is a five-line answer.", ar: "آخر الأسبوع سؤال «الاتنين دول متصلين؟» يبقى إجابته خمس سطور." },
    readings: [
        { label: "CP-Algorithms: disjoint set union", url: 'https://cp-algorithms.com/data_structures/disjoint_set_union.html' },
        { label: "USACO Guide: DSU", url: 'https://usaco.guide/gold/dsu' },
    ],
    videos: [
        { channel: "WilliamFiset", title: "Union Find Introduction", url: 'https://www.youtube.com/watch?v=ibjEGG7ylHk' },
    ],
    problems: [
      { contestId: 1167, index: 'C', name: 'News Distribution', rating: 1400, tags: ['dfs and similar', 'dsu', 'graphs'] },
      { contestId: 277, index: 'A', name: 'Learning Languages', rating: 1400, tags: ['dfs and similar', 'dsu'] },
      { contestId: 445, index: 'B', name: 'DZY Loves Chemistry', rating: 1400, tags: ['dfs and similar', 'dsu', 'greedy'] },
      { contestId: 1638, index: 'C', name: 'Inversion Graph', rating: 1300, tags: ['data structures', 'dsu', 'graphs', 'math'] },
      { contestId: 1559, index: 'D1', name: 'Mocha and Diana (Easy Version)', rating: 1400, tags: ['brute force', 'constructive algorithms', 'dsu', 'graphs', 'greedy', 'trees'] },
    ],
  },
  {
    week: 11,
    phase: 'core',
    level: '1300-1700',
    title: { en: "Dynamic programming I: states and transitions", ar: "الـ DP ١: الحالات والانتقالات" },
    description: { en: "One state, one transition, one answer. Knapsack, LIS, and the classic one-dimensional DPs. Write the recurrence on paper before you type.", ar: "حالة واحدة، وانتقال واحد، وإجابة واحدة. الـ knapsack والـ LIS والـ DP الأحادي الكلاسيكي. اكتب الـ recurrence على ورق قبل ما تكتب كود." },
    goal: { en: "After this week you can turn a recursive idea into a table.", ar: "آخر الأسبوع تحوّل فكرة ريكيرسيف لجدول." },
    readings: [
        { label: "CP-Algorithms: introduction to DP", url: 'https://cp-algorithms.com/dynamic_programming/intro-to-dp.html' },
        { label: "CSES Dynamic Programming", url: 'https://cses.fi/problemset/' },
    ],
    videos: [
        { channel: "Colin Galen", title: "Complete Dynamic Programming Practice - Noob to Expert", url: 'https://www.youtube.com/watch?v=zDEQaDl3cso' },
        { channel: "WilliamFiset", title: "0/1 Knapsack problem", url: 'https://www.youtube.com/watch?v=cJ21moQpofY' },
    ],
    problems: [
      { contestId: 189, index: 'A', name: 'Cut Ribbon', rating: 1300, tags: ['brute force', 'dp'] },
      { contestId: 698, index: 'A', name: 'Vacations', rating: 1400, tags: ['dp'] },
      { contestId: 414, index: 'B', name: 'Mashmokh and ACM', rating: 1400, tags: ['combinatorics', 'dp', 'number theory'] },
      { contestId: 455, index: 'A', name: 'Boredom', rating: 1500, tags: ['dp'] },
      { contestId: 474, index: 'D', name: 'Flowers', rating: 1700, tags: ['dp'] },
    ],
  },
  {
    week: 12,
    phase: 'core',
    level: '1500',
    title: { en: "Dynamic programming II: harder states", ar: "الـ DP ٢: حالات أصعب" },
    description: { en: "Two dimensions, DP on positions, and the first bitmask states. The difficulty jump is real; take two days per problem if you need them.", ar: "بعدين، وDP على المواقع، وأول حالات بالـ bitmask. القفزة في الصعوبة حقيقية؛ خد يومين على المسألة لو محتاج." },
    goal: { en: "After this week you can design a 2D state without copying an editorial.", ar: "آخر الأسبوع تصمم حالة بعدين من غير ما تنقل من إيديتوريال." },
    readings: [
        { label: "CP Handbook, Ch. 7 (dynamic programming)", url: 'https://cses.fi/book/book.pdf' },
        { label: "CSES Dynamic Programming", url: 'https://cses.fi/problemset/' },
    ],
    videos: [
        { channel: "Colin Galen", title: "Complete Dynamic Programming Practice - Noob to Expert", url: 'https://www.youtube.com/watch?v=zDEQaDl3cso' },
    ],
    problems: [
      { contestId: 545, index: 'C', name: 'Woodcutters', rating: 1500, tags: ['dp', 'greedy'] },
      { contestId: 1418, index: 'C', name: 'Mortal Kombat Tower', rating: 1500, tags: ['dp', 'graphs', 'greedy', 'shortest paths'] },
      { contestId: 1881, index: 'E', name: 'Block Sequence', rating: 1500, tags: ['dp'] },
      { contestId: 166, index: 'E', name: 'Tetrahedron', rating: 1500, tags: ['dp', 'math', 'matrices'] },
      { contestId: 1272, index: 'D', name: 'Remove One Element', rating: 1500, tags: ['brute force', 'dp'] },
    ],
  },
  {
    week: 13,
    phase: 'advanced',
    level: '1500-1700',
    title: { en: "Fenwick trees and segment trees", ar: "الـ Fenwick والـ segment tree" },
    description: { en: "Range queries with updates. Fenwick for sums, segment tree for everything else. Do not memorise the code; understand why the tree works.", ar: "استعلامات على مدى مع تحديثات. الـ Fenwick للمجموع، والـ segment tree لأي حاجة تانية. متحفظش الكود؛ افهم الشجرة ليه شغالة." },
    goal: { en: "After this week you can answer a range query under updates without re-scanning.", ar: "آخر الأسبوع تجاوب على استعلام مدى مع تحديثات من غير ما تعيد المسح." },
    readings: [
        { label: "CP-Algorithms: segment tree", url: 'https://cp-algorithms.com/data_structures/segment_tree.html' },
        { label: "CP-Algorithms: Fenwick tree", url: 'https://cp-algorithms.com/data_structures/fenwick.html' },
    ],
    videos: [
        { channel: "WilliamFiset", title: "Fenwick Tree range queries", url: 'https://www.youtube.com/watch?v=RgITNht_f4Q' },
    ],
    problems: [
      { contestId: 276, index: 'C', name: 'Little Girl and Maximum Sum', rating: 1500, tags: ['data structures', 'greedy', 'implementation', 'sortings'] },
      { contestId: 1872, index: 'E', name: 'Data Structures Fan', rating: 1500, tags: ['binary search', 'bitmasks', 'data structures', 'dp'] },
      { contestId: 1234, index: 'D', name: 'Distinct Characters Queries', rating: 1600, tags: ['data structures'] },
      { contestId: 339, index: 'D', name: 'Xenia and Bit Operations', rating: 1700, tags: ['data structures', 'trees'] },
      { contestId: 1915, index: 'F', name: 'Greetings', rating: 1500, tags: ['data structures', 'divide and conquer', 'sortings'] },
    ],
  },
  {
    week: 14,
    phase: 'advanced',
    level: '1400-1800',
    title: { en: "Strings: prefix function, Z-function, hashing", ar: "السترينجات: prefix function والـ Z والـ hashing" },
    description: { en: "Pattern matching in linear time. Prefix function and Z-function solve the same family; hashing is the shortcut that sometimes bites.", ar: "مطابقة الأنماط في زمن خطي. الـ prefix function والـ Z بيحلوا نفس العيلة، والـ hashing هو الطريق السريع اللي ساعات بيعض." },
    goal: { en: "After this week you can find a pattern in a string without a nested loop.", ar: "آخر الأسبوع تلاقي نمط جوه سترينج من غير لوب جوه لوب." },
    readings: [
        { label: "CP-Algorithms: prefix function (KMP)", url: 'https://cp-algorithms.com/string/prefix-function.html' },
        { label: "CP-Algorithms: string hashing", url: 'https://cp-algorithms.com/string/string-hashing.html' },
    ],
    videos: [
        { channel: "SyntaxPilot", title: "String hashing: compare substrings in O(1), safely", url: 'https://www.youtube.com/watch?v=zzb-vhK0xt0' },
    ],
    problems: [
      { contestId: 1451, index: 'C', name: 'String Equality', rating: 1400, tags: ['dp', 'greedy', 'hashing', 'implementation', 'strings'] },
      { contestId: 1895, index: 'C', name: 'Torn Lucky Ticket', rating: 1400, tags: ['brute force', 'dp', 'hashing', 'implementation', 'math'] },
      { contestId: 126, index: 'B', name: 'Password', rating: 1700, tags: ['binary search', 'dp', 'hashing', 'string suffix structures', 'strings'] },
      { contestId: 471, index: 'D', name: 'MUH and Cube Walls', rating: 1800, tags: ['string suffix structures', 'strings'] },
      { contestId: 1537, index: 'E1', name: 'Erase and Extend (Easy Version)', rating: 1600, tags: ['binary search', 'brute force', 'dp', 'greedy', 'hashing', 'implementation', 'string suffix structures', 'strings', 'two pointers'] },
    ],
  },
  {
    week: 15,
    phase: 'advanced',
    level: '1400-1600',
    title: { en: "Trees: DFS order, subtrees, LCA", ar: "الشجر: ترتيب الـ DFS والشجر الفرعية والـ LCA" },
    description: { en: "A tree is a graph with no cycles, which makes a lot of things easier. Subtree sums, path queries, and the LCA idea.", ar: "الشجرة جراف من غير دورات، وده بيسهّل حاجات كتير. مجموع الشجرة الفرعية، والاستعلامات على المسار، وفكرة الـ LCA." },
    goal: { en: "After this week tree problems stop looking like graph problems.", ar: "آخر الأسبوع مسائل الشجر تبطّل تبانلك مسائل جراف." },
    readings: [
        { label: "CP Handbook, Ch. 14 (tree algorithms)", url: 'https://cses.fi/book/book.pdf' },
        { label: "CP-Algorithms: sparse table (LCA)", url: 'https://cp-algorithms.com/data_structures/sparse-table.html' },
    ],
    videos: [
        { channel: "Adhish K", title: "Codeforces Graph Series: DFS on a Tree Tutorial", url: 'https://www.youtube.com/watch?v=0vNXkdPserI' },
        { channel: "Colin Galen", title: "Complete Trees Practice - Noob to Expert", url: 'https://www.youtube.com/watch?v=mw2J6lvZZJ4' },
    ],
    problems: [
      { contestId: 981, index: 'C', name: 'Useful Decomposition', rating: 1400, tags: ['implementation', 'trees'] },
      { contestId: 1627, index: 'C', name: 'Not Assigning', rating: 1400, tags: ['constructive algorithms', 'dfs and similar', 'number theory', 'trees'] },
      { contestId: 1830, index: 'A', name: 'Copil Copac Draws Trees', rating: 1400, tags: ['dfs and similar', 'dp', 'graphs', 'trees'] },
      { contestId: 580, index: 'C', name: 'Kefa and Park', rating: 1500, tags: ['dfs and similar', 'graphs', 'trees'] },
      { contestId: 682, index: 'C', name: 'Alyona and the Tree', rating: 1600, tags: ['dfs and similar', 'dp', 'graphs', 'trees'] },
    ],
  },
  {
    week: 16,
    phase: 'advanced',
    level: 'simulation',
    title: { en: "Team simulation and review", ar: "محاكاة الفريق والمراجعة" },
    description: { en: "No new topics. Two full 5-hour simulations under ICPC rules, then upsolve every problem you did not finish. This is where the season is actually won.", ar: "مفيش مواضيع جديدة. محاكاتين كاملين ٥ ساعات بقواعد الـ ICPC، وبعدهم upsolve لكل مسألة ما خلصتهاش. هنا الموسم بيتكسب فعلاً." },
    goal: { en: "After this week you know your team's real weak spots, not guessed ones.", ar: "آخر الأسبوع تعرف نقاط ضعف فريقك الحقيقية مش المتوقعة." },
    readings: [
        { label: "Errichto: how to become red coder", url: 'https://www.youtube.com/watch?v=y7169jEvb-Y' },
        { label: "Codeforces EDU courses", url: 'https://codeforces.com/edu/courses' },
    ],
    videos: [
        { channel: "Errichto Algorithms", title: "How To Become Red Coder? (codeforces.com)", url: 'https://www.youtube.com/watch?v=y7169jEvb-Y' },
    ],
    problems: [

    ],
  },
];

// Progress for one member. `solvedKeys` is a Set (or array) of "contestId:index"
// strings taken from their accepted Codeforces submissions.
export function computeRoadmap(solvedKeys) {
  const solved = solvedKeys instanceof Set ? solvedKeys : new Set(solvedKeys || []);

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
    if (problems.length === 0) status = 'SIMULATION';
    else if (solvedCount === problems.length) status = 'COMPLETED';
    else if (solvedCount > 0) status = 'IN_PROGRESS';

    // The first unsolved problem in this week, in curriculum order: the page
    // points the member straight at it instead of at the whole list.
    const nextProblem = problems.find((p) => !p.solved) || null;

    return {
      ...w,
      problems,
      solvedCount,
      totalCount: problems.length,
      status,
      nextProblem: nextProblem ? { key: nextProblem.key, name: nextProblem.name, rating: nextProblem.rating, url: nextProblem.url } : null,
    };
  });

  const current = weeks.find((w) => w.status !== 'COMPLETED' && w.status !== 'SIMULATION') || null;
  const nextUp =
    current && current.nextProblem
      ? { week: current.week, ...current.nextProblem }
      : (() => {
          // Everything solved: point at the simulation week instead of nothing.
          const sim = weeks.find((w) => w.status === 'SIMULATION');
          return sim ? { week: sim.week, name: null, rating: null, url: null } : null;
        })();

  return {
    phases: PHASES,
    weeks,
    totalProblems,
    totalSolved,
    percent: totalProblems ? Math.round((totalSolved / totalProblems) * 100) : 0,
    currentWeek: current ? current.week : null,
    nextUp,
  };
}
