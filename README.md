# A* Arena

An interactive pathfinding visualizer where BFS, Dijkstra, A*, and Greedy Best-First race side by side on a shared editable 30×20 grid. Draw walls and mud tiles (cost 5), drag the start and goal markers, predict which algorithm will be most efficient, and watch open and closed nodes expand in real time.

## Features
- **Side-by-side race:** Compares expanded nodes, path cost, and final paths (using Manhattan distance as the heuristic for A* and Greedy).
- **Preset maps:** Quickly test *Open field*, *U-trap*, *Mud swamp*, *Wall with gap*, and *Random* layouts.
- **Prediction mode:** Pick the winner before launching a race, track your score, and adjust playback speed.
- **Zero-build static site:** Built with vanilla HTML, CSS, and JavaScript (Canvas)—open `index.html` locally or deploy directly to Vercel.
