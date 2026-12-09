import bcrypt from "bcryptjs";
import { materials } from "./materials.js";
const passHash = bcrypt.hashSync("CampusDemo26!", 10);
export const testAccounts = [
  {
    title: "Student",
    email: "2024-3-60-101@std.ewubd.edu",
    password: "CampusDemo26!",
  },
  {
    title: "Note provider",
    email: "2024-3-60-102@std.ewubd.edu",
    password: "CampusDemo26!",
  },
  {
    title: "Administrator",
    email: "admin@campussync.test",
    password: "CampusDemo26!",
  },
  {
    title: "Moderator",
    email: "moderator@campussync.test",
    password: "CampusDemo26!",
  },
];
export function createSeed(config = {}) {
  const now = Date.now();
  const ago = (m) => now - m * 60000;
  const names = [
    "Arif Rahman",
    "Nusrat Jahan",
    "Tanvir Hasan",
    "Safa Ahmed",
    "Rafi Islam",
    "Meher Akter",
    "Sami Chowdhury",
    "Tania Sultana",
    "Campus Administrator",
    "Campus Moderator",
  ];
  const users = names.map((name, i) => ({
    id: `u${i + 1}`,
    name,
    email:
      i < 8 ? `2024-3-60-${101 + i}@std.ewubd.edu` : testAccounts[i - 6].email,
    studentId: i < 8 ? `2024-3-60-${101 + i}` : "",
    role: i === 8 ? "admin" : i === 9 ? "moderator" : "student",
    mobile: `01700000${String(100 + i)}`,
    department: i === 5 ? "EEE" : "CSE",
    semester: "Fall 2026",
    skills:
      i === 3
        ? "UI/UX, Figma, React"
        : i === 2
          ? "Python, Data analysis"
          : "React, JavaScript, Research",
    interests:
      i === 3
        ? "Smart campus, accessible interfaces"
        : "Education technology, sustainable cities",
    bio: "Learning, sharing, and building together at East West University.",
    avatar: i < 8 ? `/portraits/u${i + 1}.jpg` : "",
    passwordHash: passHash,
    verified: true,
    active: true,
    epoch: 0,
    createdAt: ago(18000),
  }));
  const definitions = [
    [
      "Data Structures & Algorithms",
      "CSE 207",
      "Trees, graphs & traversal",
      "trees",
      80,
      "u2",
      12,
      "blue",
    ],
    [
      "Database Management Systems",
      "CSE 302",
      "Relational models & normalization",
      "data",
      0,
      "u6",
      150,
      "violet",
    ],
    [
      "Calculus I: Revision Notes",
      "MAT 101",
      "Limits, derivatives & integrals",
      "calculus",
      60,
      "u4",
      210,
      "sand",
    ],
    [
      "System Analysis & Design",
      "CSE 347",
      "Requirements & system models",
      "systems",
      100,
      "u1",
      320,
      "mint",
    ],
    [
      "Graph Theory Essentials",
      "CSE 207",
      "Graph search & complexity",
      "trees",
      0,
      "u3",
      860,
      "mint",
    ],
    [
      "Relational Design Workbook",
      "CSE 302",
      "Normalization practice",
      "data",
      100,
      "u2",
      1120,
      "blue",
    ],
    [
      "Integration Study Guide",
      "MAT 101",
      "Integral calculus",
      "calculus",
      70,
      "u5",
      1640,
      "sand",
    ],
    [
      "From Requirements to Diagrams",
      "CSE 347",
      "Component modeling",
      "systems",
      0,
      "u4",
      1980,
      "violet",
    ],
  ];
  const notes = definitions.map(
    ([title, course, topic, material, price, ownerId, m, tone], i) => ({
      id: `n${i + 1}`,
      title,
      course,
      topic,
      description: `A clear, exam-focused guide to ${topic.toLowerCase()}, with worked examples, practice questions, and a revision checklist.`,
      department: "CSE",
      semester: "Fall 2026",
      price,
      ownerId,
      createdAt: ago(m),
      tone,
      material: materials[material],
      images: [],
      pages: materials[material].length,
      removed: false,
    }),
  );
  const posts = [
    {
      id: "s1",
      kind: "study",
      ownerId: "u3",
      title: "Database Systems study circle",
      course: "CSE 302",
      body: "Looking for two study partners to revise normalization and relational algebra. We can meet at the library after our Tuesday classes.",
      skills: "Database design",
      createdAt: ago(38),
    },
    {
      id: "c1",
      kind: "capstone",
      ownerId: "u4",
      title: "Smart Campus — looking for a UI/UX teammate",
      course: "CSE 400",
      body: "We are building an accessible campus navigation app for our capstone. Looking for a teammate who enjoys user research, prototyping, and thoughtful interfaces.",
      skills: "UI/UX, Figma, React",
      createdAt: ago(64),
    },
    {
      id: "b1",
      kind: "book",
      ownerId: "u5",
      title: "Introduction to Algorithms",
      course: "CSE 207",
      body: "A well-kept third edition. Available to borrow for two weeks; collection from the university library.",
      author: "Thomas H. Cormen et al.",
      condition: "Very good",
      createdAt: ago(120),
    },
    {
      id: "s2",
      kind: "study",
      ownerId: "u1",
      title: "System analysis exam preparation",
      course: "CSE 347",
      body: "Let’s work through use cases and DFDs together before the final. Open to anyone in CSE 347.",
      skills: "Systems analysis",
      createdAt: ago(270),
    },
    {
      id: "c2",
      kind: "capstone",
      ownerId: "u7",
      title: "A low-cost air quality monitor",
      course: "CSE 400",
      body: "Our team is combining low-cost sensors with a simple visualization dashboard. Join us if you have an interest in IoT or embedded systems.",
      skills: "IoT, Arduino, Python",
      createdAt: ago(450),
    },
    {
      id: "b2",
      kind: "book",
      ownerId: "u1",
      title: "Database System Concepts",
      course: "CSE 302",
      body: "Seventh edition with light pencil annotations. Happy to lend it for the semester.",
      author: "Abraham Silberschatz",
      condition: "Good",
      createdAt: ago(630),
    },
    {
      id: "s3",
      kind: "study",
      ownerId: "u8",
      title: "Calculus problem-solving sessions",
      course: "MAT 101",
      body: "Weekly practice on derivatives and integrals. Bring a problem you would like to solve together.",
      skills: "Calculus",
      createdAt: ago(710),
    },
    {
      id: "b3",
      kind: "book",
      ownerId: "u6",
      title: "Engineering Mathematics",
      course: "MAT 101",
      body: "Available for a one-week loan before finals.",
      author: "K. A. Stroud",
      condition: "Like new",
      createdAt: ago(1210),
    },
  ].map((p) => ({
    ...p,
    department: p.ownerId === "u6" ? "EEE" : "CSE",
    semester: "Fall 2026",
    status: p.kind === "book" ? "available" : "open",
    comments: [],
  }));
  const purchases = [],
    reviews = [];
  for (const [ni, buyers] of [
    [0, ["u3", "u4", "u5", "u6", "u7"]],
    [2, ["u3", "u2", "u8"]],
    [3, ["u2", "u3", "u4"]],
    [5, ["u1", "u5", "u8"]],
    [6, ["u7", "u8"]],
  ]) {
    const n = notes[ni];
    buyers.forEach((buyerId, j) => {
      const k = purchases.length + 1;
      const p = {
        id: `p${k}`,
        noteId: n.id,
        buyerId,
        ownerId: n.ownerId,
        amount: n.price,
        status: "paid",
        method: "gateway",
        trx: `DEMO${String(k).padStart(7, "0")}`,
        share: n.price * 0.8,
        fee: n.price * 0.2,
        createdAt: ago(400 + k * 15),
        paidAt: ago(400 + k * 15),
        pdfStatus: "Ready",
      };
      purchases.push(p);
      reviews.push({
        id: `r${k}`,
        purchaseId: p.id,
        noteId: n.id,
        buyerId,
        rating: j === 2 ? 4 : 5,
        comment:
          j === 0
            ? "The worked examples made revision much easier. Clear and well organized."
            : j === 2
              ? "Useful notes, especially the practice questions."
              : "A helpful reference for this course.",
        createdAt: ago(300 + k),
      });
    });
  }
  const activity = [
    ...notes.map((n) => ({
      id: `a${n.id}`,
      actorId: n.ownerId,
      kind: "note",
      title: n.title,
      targetId: n.id,
      course: n.course,
      createdAt: n.createdAt,
    })),
    ...posts.map((p) => ({
      id: `a${p.id}`,
      actorId: p.ownerId,
      kind: p.kind,
      title: p.title,
      targetId: p.id,
      course: p.course,
      createdAt: p.createdAt,
    })),
  ].sort((a, b) => b.createdAt - a.createdAt);
  return {
    users,
    notes,
    posts,
    purchases,
    reviews,
    activity,
    requests: [
      {
        id: "req1",
        postId: "s2",
        senderId: "u8",
        ownerId: "u1",
        kind: "study",
        status: "pending",
        createdAt: ago(85),
      },
    ],
    notifications: [
      {
        id: "welcome1",
        userId: "u1",
        title: "New study partner request",
        message: "Tania Sultana would like to join your study session.",
        link: "/activity",
        read: false,
        createdAt: ago(85),
      },
      {
        id: "welcome2",
        userId: "u1",
        title: "Your PDF is ready",
        message: "Relational Design Workbook is available in your library.",
        link: "/library",
        read: false,
        createdAt: ago(180),
      },
    ],
    withdrawals: [],
    refunds: [],
    reports: [],
    audit: [],
    challenges: [],
    attempts: {},
    settings: {
      minPrice: 20,
      maxPrice: 500,
      providerPercent: 80,
      minWithdrawal: 100,
      semester: "Fall 2026",
      university: "East West University",
      contentRules:
        "Share only your original notes or materials you have permission to distribute.",
      ...config,
    },
    bookmarks: [],
  };
}
