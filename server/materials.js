export const materials = {
  trees: [
    [
      "Tree fundamentals",
      "A tree is a connected, acyclic graph. A rooted tree defines parent and child relationships. The depth of a node is its distance from the root; height is the longest downward path to a leaf.",
      "Practice: Draw a binary search tree by inserting 8, 3, 10, 1, 6 and 14 in that order. Label every leaf and calculate the root height.",
    ],
    [
      "Traversals",
      "Inorder traversal visits left subtree, root, then right subtree. On a binary search tree this produces sorted keys. Preorder records a root before its descendants. Postorder processes the descendants first.",
      "Worked example: For the example tree, inorder gives 1, 3, 6, 8, 10, 14. Preorder begins 8, 3, 1, 6.",
    ],
    [
      "Graphs and search",
      "Represent a sparse graph using adjacency lists. Breadth-first search maintains a queue and discovers vertices by distance. Depth-first search uses a stack or recursion. Both run in O(V + E) time with adjacency lists.",
      "Check your understanding: Explain why BFS finds shortest paths in unweighted graphs and does not guarantee them for weighted edges.",
    ],
    [
      "Revision checklist",
      "Compare O(log n) balanced search with O(n) worst-case search. Identify when a queue, stack or priority queue matches the problem. Trace a traversal by hand before writing code.",
      "Self-test: Connect five vertices in a cycle. Run BFS starting at vertex A, recording the visited set at every step.",
    ],
  ],
  data: [
    [
      "Relational concepts",
      "A relation is a set of tuples with named attributes. A candidate key uniquely identifies a tuple. Domain constraints define legal values; referential integrity preserves meaningful relationships.",
      "Exercise: Identify candidate keys for a course catalogue. Explain why a course title may not be unique.",
    ],
    [
      "Functional dependencies",
      "A functional dependency X determines Y when equal X values imply equal Y values. Dependencies express domain rules, not coincidences in a small sample.",
      "Practice: Split a student-course enrolment record into independent facts about students, courses and enrolments.",
    ],
    [
      "Normalization",
      "First normal form requires atomic values. Second normal form removes partial dependency of non-key attributes on part of a composite key. Third normal form addresses transitive dependencies.",
      "Revision prompt: Describe an update anomaly and how a lossless decomposition avoids it.",
    ],
  ],
  calculus: [
    [
      "Limits and continuity",
      "A limit describes the value approached by a function near an input. Continuity at a point requires an existing function value, an existing limit, and equality of the two.",
      "Example: Factor (x squared minus 1) divided by (x minus 1). Its limit at 1 is 2, even though the original expression is undefined there.",
    ],
    [
      "Differentiation",
      "The derivative measures instantaneous rate of change. Use the product rule for products, quotient rule for quotients and chain rule for nested functions.",
      "Practice: Differentiate (3x + 2) squared. Applying the chain rule gives 6(3x + 2).",
    ],
    [
      "Integration",
      "An antiderivative reverses differentiation. The fundamental theorem of calculus relates definite integrals to differences between antiderivative values.",
      "Example: The integral of 2x from 0 to 3 is 9. Check by evaluating x squared at the two bounds.",
    ],
  ],
  systems: [
    [
      "Requirements analysis",
      "A functional requirement describes a behavior of a system. A non-functional requirement constrains reliability, usability or performance. Stakeholder interviews help distinguish goals from implementation details.",
      "Practice: Write three testable acceptance criteria for a university book-lending service.",
    ],
    [
      "Data flow diagrams",
      "A context diagram depicts a system as one process with its external entities. A Level 1 diagram decomposes that process into major functions and their information flows.",
      "Balance the diagrams: every external input or output at the context level should be accounted for after decomposition.",
    ],
    [
      "Component models",
      "A component exposes provided interfaces and depends on required interfaces. Keep business rules behind those contracts so that service implementations remain replaceable.",
      "Exercise: Identify the boundaries between a note catalogue, payment verification and protected PDF delivery.",
    ],
  ],
};
