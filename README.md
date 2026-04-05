# PathQuest MIT — Campus Pathfinding Visualizer

Interactive **25×50 grid** visualizer for **Manipal Institute of Technology (MIT)**-style campus pathfinding. Compare **BFS** (uninformed, queue-based) and **A\*** (informed, **Manhattan distance** heuristic) for AI coursework (e.g. CO2/CO3: uninformed vs informed search).

## Features

- **Landmarks** for start/goal (e.g. Hostel 10th Block, Academic Block 5, Food Court 2)
- **Drag** to paint walls; **Shift + drag** to erase
- **Run BFS**, **`Run A*`**, or **Compare both** (BFS stays visible while A* runs; dual path/visited colors)
- **Analytics**: time taken (animation), nodes visited, shortest path distance; **side-by-side** table after compare
- **Manipal blue / orange** theme, **Tailwind CSS**, fixed-step animation pacing

## Tech stack

- [React 19](https://react.dev/) (hooks: `useState`, `useEffect`, `useMemo`, `useCallback`)
- [Vite 8](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`)

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 20+ (or current LTS)

```bash
git clone <your-repo-url>
cd PathQuest-MIT
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

| Script        | Description              |
| ------------- | ------------------------ |
| `npm run dev` | Start dev server + HMR   |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint               |

## Project structure

```
src/
  algorithms/
    astar.js      # A* with Manhattan h, uniform grid cost
    bfs.js        # BFS with queue
  components/
    Node.jsx      # Grid cell (memoized)
    Visualizer.jsx # Main UI, animation, analytics
  data/
    landmarks.js  # Named pins (row/col on grid)
  utils/
    grid.js       # Grid size, cell helpers
  App.jsx
  main.jsx
  index.css     # Tailwind + theme tokens
```

## Algorithms (summary)

- **BFS:** Frontier is a FIFO **queue**; first path to goal is shortest in **unweighted** 4-connected grids.
- **A\*:** **f = g + h**, **h** = Manhattan distance to goal; open set with tie-breaking on **h**.

## Pushing to a new remote

```bash
git init   # skip if already a repo
git add .
git commit -m "Initial commit: PathQuest MIT pathfinding visualizer"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

## License

This project is for educational use. Add a license file if you need one for your course or publication.
