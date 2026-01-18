export const mockUser = {
  name: "Alex Rivera",
  email: "alex@example.com",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
  elo: 1450,
  eloDelta: +130,
  eloHistory: [
    { date: "Oct 1", value: 1200 },
    { date: "Oct 15", value: 1250 },
    { date: "Nov 1", value: 1320 },
    { date: "Nov 15", value: 1380 },
    { date: "Dec 1", value: 1450 },
  ],
  skills: [
    { category: "Algorithms", strength: 0.85, wobble: 0.1, color: "#22d3ee" },
    { category: "System Design", strength: 0.65, wobble: 0.4, color: "#a78bfa" },
    { category: "Frontend", strength: 0.92, wobble: 0.05, color: "#34d399" },
    { category: "Backend", strength: 0.78, wobble: 0.2, color: "#f472b6" },
    { category: "Databases", strength: 0.55, wobble: 0.5, color: "#fbbf24" },
    { category: "Machine Learning", strength: 0.42, wobble: 0.6, color: "#fb923c" },
  ],
  strengths: ["Array Manipulation", "React Components", "REST APIs"],
  weaknesses: ["Dynamic Programming", "Database Optimization", "System Design"],
};

export const recommendedProblems = [
  {
    id: "p1",
    title: "LRU Cache Implementation",
    difficulty: "Hard",
    category: "Algorithms",
    tags: ["Data Structures", "Caching"],
    matchScore: 95,
    timeEstimate: "45 min",
  },
  {
    id: "p2",
    title: "Design a Global Rate Limiter",
    difficulty: "Medium",
    category: "System Design",
    tags: ["Distributed Systems", "Networking"],
    matchScore: 88,
    timeEstimate: "60 min",
  },
  {
    id: "p3",
    title: "React Virtualized List",
    difficulty: "Medium",
    category: "Frontend",
    tags: ["Performance", "React"],
    matchScore: 82,
    timeEstimate: "30 min",
  },
  {
    id: "p4",
    title: "Binary Tree Maximum Path Sum",
    difficulty: "Hard",
    category: "Algorithms",
    tags: ["Trees", "Dynamic Programming"],
    matchScore: 78,
    timeEstimate: "40 min",
  },
  {
    id: "p5",
    title: "Design URL Shortener",
    difficulty: "Easy",
    category: "System Design",
    tags: ["Hashing", "Databases"],
    matchScore: 75,
    timeEstimate: "45 min",
  },
  {
    id: "p6",
    title: "Database Query Optimization",
    difficulty: "Medium",
    category: "Databases",
    tags: ["SQL", "Indexing"],
    matchScore: 90,
    timeEstimate: "35 min",
  },
];

export const diagnosticProblems = [
  {
    id: "d1",
    title: "Two Sum",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
    ],
  },
  {
    id: "d2",
    title: "Valid Parentheses",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
    examples: [
      { input: 's = "()"', output: "true" },
      { input: 's = "()[]{}"', output: "true" },
    ],
  },
  {
    id: "d3",
    title: "Merge Two Sorted Lists",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Merge two sorted linked lists and return it as a sorted list.",
    examples: [
      { input: "l1 = [1,2,4], l2 = [1,3,4]", output: "[1,1,2,3,4,4]" },
    ],
  },
  {
    id: "d4",
    title: "Maximum Subarray",
    difficulty: "Medium",
    category: "Algorithms",
    description: "Given an integer array nums, find the subarray with the largest sum, and return its sum.",
    examples: [
      { input: "nums = [-2,1,-3,4,-1,2,1,-5,4]", output: "6" },
    ],
  },
  {
    id: "d5",
    title: "Reverse Linked List",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Given the head of a singly linked list, reverse the list, and return the reversed list.",
    examples: [
      { input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" },
    ],
  },
];

export const mockProblem = {
  id: "p1",
  title: "LRU Cache Implementation",
  difficulty: "Hard",
  category: "Algorithms",
  tags: ["Data Structures", "Caching", "Hash Map", "Doubly Linked List"],
  description: `Design a data structure that follows the constraints of a **Least Recently Used (LRU) cache**.

Implement the \`LRUCache\` class:

- \`LRUCache(int capacity)\` Initialize the LRU cache with positive size capacity.
- \`int get(int key)\` Return the value of the key if the key exists, otherwise return -1.
- \`void put(int key, int value)\` Update the value of the key if the key exists. Otherwise, add the key-value pair to the cache. If the number of keys exceeds the capacity from this operation, evict the least recently used key.

The functions \`get\` and \`put\` must each run in **O(1)** average time complexity.`,
  examples: [
    {
      input: '["LRUCache", "put", "put", "get", "put", "get", "put", "get", "get", "get"]\n[[2], [1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]]',
      output: "[null, null, null, 1, null, -1, null, -1, 3, 4]",
      explanation: "LRU cache operations with capacity 2",
    },
  ],
  hints: [
    "Consider using a combination of Hash Map and Doubly Linked List",
    "The Hash Map provides O(1) access to cache items",
    "The Doubly Linked List maintains the order of usage",
    "Move accessed items to the front of the list",
  ],
  starterCode: `class LRUCache {
  constructor(capacity) {
    // Initialize your data structure here
  }

  get(key) {
    // Return the value if key exists, else -1
  }

  put(key, value) {
    // Insert or update the key-value pair
  }
}`,
  solution: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key) {
    if (!this.cache.has(key)) return -1;
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  put(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      this.cache.delete(this.cache.keys().next().value);
    }
    this.cache.set(key, value);
  }
}`,
};

export const mockInterviewReport = {
  id: "int-123",
  score: 78,
  duration: "32:45",
  date: "December 15, 2024",
  problem: "LRU Cache Implementation",
  timeline: [
    { time: "00:00", event: "Interview started", type: "neutral" },
    { time: "02:30", event: "Problem explained clearly", type: "positive" },
    { time: "05:15", event: "Started coding approach", type: "neutral" },
    { time: "12:00", event: "Hint requested for edge case", type: "warning" },
    { time: "18:45", event: "Correct implementation of get()", type: "positive" },
    { time: "24:30", event: "Minor syntax error fixed", type: "warning" },
    { time: "28:00", event: "All test cases passed", type: "positive" },
    { time: "32:45", event: "Interview completed", type: "neutral" },
  ],
  detectedIssues: [
    { type: "Edge Case", description: "Initially missed handling empty cache scenario" },
    { type: "Complexity", description: "First approach was O(n) instead of O(1)" },
    { type: "Communication", description: "Could explain thought process more clearly" },
  ],
  strengths: [
    "Good understanding of data structures",
    "Clean code organization",
    "Effective debugging skills",
  ],
  recommendations: [
    "Practice more dynamic programming problems",
    "Work on explaining approach before coding",
    "Review time complexity analysis",
  ],
  transcript: [
    { time: "00:00", speaker: "AI", text: "Hello! Today we'll be working on implementing an LRU Cache. Can you explain your approach?" },
    { time: "00:45", speaker: "User", text: "I'll use a combination of a HashMap and a Doubly Linked List to achieve O(1) operations." },
    { time: "02:30", speaker: "AI", text: "Great approach! Go ahead and start implementing." },
    { time: "12:00", speaker: "User", text: "I'm stuck on handling the capacity limit. Can I get a hint?" },
    { time: "12:15", speaker: "AI", text: "Think about what should happen when you exceed capacity - which item gets removed?" },
    { time: "28:00", speaker: "AI", text: "Excellent! All test cases are passing. Let's discuss the time complexity." },
  ],
  eloChange: +45,
};

export const companies = [
  { name: "Google", logo: "https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png" },
  { name: "Meta", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Meta_Platforms_Inc._logo.svg/200px-Meta_Platforms_Inc._logo.svg.png" },
  { name: "Amazon", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/200px-Amazon_logo.svg.png" },
  { name: "Apple", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/Apple_logo_black.svg/100px-Apple_logo_black.svg.png" },
  { name: "Microsoft", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/200px-Microsoft_logo.svg.png" },
  { name: "Netflix", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Netflix_2015_logo.svg/200px-Netflix_2015_logo.svg.png" },
];

export const fields = [
  { name: "Software Engineering", icon: "Code" },
  { name: "Data Science", icon: "BarChart" },
  { name: "Product Management", icon: "Briefcase" },
  { name: "Machine Learning", icon: "Brain" },
  { name: "DevOps", icon: "Server" },
  { name: "Security", icon: "Shield" },
];

export const levels = [
  { name: "Entry Level", description: "0-2 years experience" },
  { name: "Mid Level", description: "2-5 years experience" },
  { name: "Senior", description: "5-8 years experience" },
  { name: "Staff+", description: "8+ years experience" },
];
