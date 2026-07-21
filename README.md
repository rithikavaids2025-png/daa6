# Matrix Chain Multiplication — DP Visualizer

A modern, responsive web application that computes the **optimal parenthesization** and **minimum scalar multiplications** for a chain of matrices using dynamic programming.

The algorithm is a direct, logic-preserving port of the original Python DP implementation into vanilla JavaScript — no frameworks, no backend, no Python in the browser. Open `index.html` and it just works.

## Features

- **Faithful algorithm port** — the JavaScript `matrixChainOrder` and `printOptimalParens` preserve the exact 1-indexed DP recurrence, loop bounds, and split table from the Python source.
- **Input section** — comma-separated matrix dimensions with validation (empty input, invalid numbers, negatives, wrong format, too few/many).
- **Example / Clear / Reset buttons** and a **Calculate** button with a short loading animation.
- **Output section** — number of matrices, minimum scalar multiplications, optimal parenthesization, per-matrix dimensions, and the full **DP Cost Table** rendered as a responsive HTML table with calculated cells highlighted (and the optimal cell accented).
- **Copy Result** button (clipboard API with legacy fallback).
- **Dark / Light mode toggle** (remembers your choice via `localStorage`, respects system preference on first visit).
- **Glassmorphism cards, gradient background, floating orbs, smooth reveal & micro-interactions.**
- **Mobile-friendly** responsive layout, plus `prefers-reduced-motion` support.

## File Structure

```
index.html   # markup, theme toggle, header, footer
style.css    # design system, glassmorphism, theming, animations, responsive
script.js    # algorithm port + validation + rendering + UI logic
README.md    # this file
```

## How to Use

1. Open `index.html` in any modern browser.
2. Enter matrix dimensions as a comma-separated list, e.g. `10, 30, 5, 60, 10` (for `n` matrices you provide `n+1` dimensions).
3. Click **Calculate**.
4. Read the minimum cost, parenthesization, and DP table. Use **Copy Result** to export.

## Algorithm

Given dimensions `dims[0..n]` where matrix `Ai` has size `dims[i-1] x dims[i]`:

```
m[i][j] = min over k in [i, j-1] of ( m[i][k] + m[k+1][j] + dims[i-1]*dims[k]*dims[j] )
s[i][j] = the k that achieved the minimum
```

- **Time complexity:** O(n³)
- **Space complexity:** O(n²)

The optimal parenthesization is reconstructed recursively from the split table `s`, identical to the Python `print_optimal_parens(s, i, j)`.

## Example

Input: `10, 30, 5, 60, 10` → matrices A1(10×30), A2(30×5), A3(5×60), A4(60×10)

- Minimum scalar multiplications: **5000**
- Optimal parenthesization: **((A1 x A2) x (A3 x A4))**

## Tech

Pure HTML5, CSS3, and vanilla JavaScript. No build step required — just open `index.html`.
