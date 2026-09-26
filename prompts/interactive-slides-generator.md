Role: Act as an expert frontend developer and computer science teacher.

Task: Create interactive presentation slides for the topic provided in the `<TOPIC>` variable. Use React.js and Tailwind CSS to build the components.

Context: These slides are for a university-level competitive programming class. The audience consists of computer science students who need to understand complex algorithms and data structures.

Rules:

* Include both dark mode and light mode functionality.

* Use a clean, professional, and tech-focused design. Do not make it look like a generic template, but keep it elegant and not too flashy.

* Create interactive animations that help explain the concepts clearly.

* When the topic involves code, display the C++ code and highlight the specific lines being executed in sync with the animation.

* Build interactive visual tools like trees, graphs, matrices, or arrays if they help explain the subject.

* Before writing any code, plan the best and most logical way to teach the specific topic.

* Keep the tone educational, engaging, and highly technical.

Format:

1. Teaching Plan: A short paragraph explaining your strategy for teaching the topic visually.

2. Code: The complete, runnable React.js and Tailwind CSS code for the interactive slides.



```html
<TOPIC>
**1. Introduction to Recursion and Overlapping Subproblems (20 minutes)**

* **The Anatomy of a Recursive Function:** Defining the base case (stopping condition) and the recursive step (state transition).
* **Visualizing the Call Stack:** How the computer handles recursive calls and why memory limits matter in competitive programming.
* **The Naive Approach (Example: Fibonacci):** Writing a standard recursive Fibonacci function in C++.
* **The Problem with Naive Recursion:** Drawing the recursion tree for `Fib(5)` to demonstrate overlapping subproblems. Show how time complexity explodes to $O(2^n)$ and why this guarantees a Time Limit Exceeded (TLE) verdict.

**2. Top-Down DP: Memoization (30 minutes)**

* **Core DP Concepts:** Briefly define Overlapping Subproblems and Optimal Substructure without heavy theory—focus on "if we've solved it before, don't solve it again."
* **What is Memoization?** Caching the results of expensive function calls.
* **C++ Implementation Basics:**
* Setting up a cache (using global arrays `int memo[MAXN]` or `std::vector`).
* Initializing the cache quickly using `memset(memo, -1, sizeof(memo))` or `std::fill`.


* **Refactoring Fibonacci:** Modifying the naive recursive C++ function to check the `memo` array before computing, and storing the result before returning.
* **Complexity Shift:** Demonstrate how memoization drops the time complexity from $O(2^n)$ to $O(n)$ by pruning the recursion tree.

**3. Bottom-Up DP: Tabulation (25 minutes)**

* **Moving from Recursion to Iteration:** Why bottom-up is often preferred in C++ competitive programming (avoids function call overhead, no risk of stack overflow on large inputs).
* **Defining the State:** Determining what `dp[i]` represents.
* **Building the Table:**
* Initializing base cases directly in the array (e.g., `dp[0] = 0`, `dp[1] = 1`).
* Writing the `for` loop to fill the array sequentially using the recurrence relation: `dp[i] = dp[i-1] + dp[i-2]`.


* **Top-Down vs. Bottom-Up:** A quick practical comparison. Top-down is easier to write when states are sparse or hard to order; bottom-up is faster and safer against memory limits.

**4. Classic CP Problem Application: Coin Change (20 minutes)**

* **Problem Statement:** Given an array of coin denominations and a target amount, find the minimum number of coins needed to make that amount.
* **Finding the State and Recurrence Relation:**
* State: `dp[i]` = minimum coins to make sum `i`.
* Transition: `dp[i] = min(dp[i], dp[i - coin] + 1)`.


* **C++ Tabulation Implementation:**
* Initializing the DP array with an "infinity" value (e.g., `1e9` or `target + 1`).
* Writing the nested loops (outer loop for the target sum 1 to $N$, inner loop for each coin).


* **Handling Unreachable States:** How to check if a sum is impossible to make and output `-1` as required by typical CP platforms.

**5. Summary and Next Steps (5 minutes)**

* **The DP Checklist:** Identify state, define base cases, find the transition, choose top-down or bottom-up.
* **Practice Recommendations:** Point students to the CSES Problem Set (Dynamic Programming section) and introductory LeetCode/Codeforces DP tags to solidify the concepts.
</TOPIC> 
```