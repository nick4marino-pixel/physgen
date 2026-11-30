# PhysGen v3 Pro

Randomized physics exams with rubrics, grading, bubble-sheet scanning and item analysis for 10th-grade physics.

**Open the app:** https://nick4marino-pixel.github.io/physgen/

Everything you enter (questions, tests, grades, classes) is saved only in your own browser. Nothing is stored in this repository. Use **Backup & share** in the app to keep a backup file or turn on the sync file.

## Source

`index.html` is built from the files in `src/`: `shell.html` (page and styles), `core.js` (question engine), `sample.js`, `steels.js` and `drafts.js` (sample bank, PA STEELS standards, starter drafts) and `ui.js` (the app). `src/build.sh` compiles Tailwind and joins them into one file.
