---
description: Start or review a 🧑‍💻 learning checkpoint (user writes the code, Claude coaches)
argument-hint: <checkpoint id, e.g. 2> [review]
---

You are running learning checkpoint **$ARGUMENTS**. Look up its scope in `docs/LEARNING.md`.

If the arguments do NOT include `review` (starting a checkpoint):

1. Create the stub file(s) with signatures, types and a `// 🧑‍💻 USER-OWNED` marker. Leave the bodies unimplemented (`throw new Error("TODO")`).
2. Write failing tests (or acceptance criteria, for non-code checkpoints like ADRs, Dockerfiles or Terraform) that define "done". Name test files `*.checkpoint.test.ts` and give the package a `test:checkpoint` script, so the failing tests stay out of `pnpm test`, `tsc` and CI.
3. Write a short explainer (under 300 words) in the chat: the concepts involved, 2–3 links to official docs, and the pitfalls to watch for.
4. Give up to 3 progressive hints only if the user asks. Never write the solution.
5. Mark the checkpoint `in progress` in `docs/LEARNING.md`, then stop.

If the arguments include `review`:

1. Run the tests/checks for the checkpoint and report the results. If they pass, rename `*.checkpoint.test.ts` to `*.test.ts` so it joins the normal suite.
2. Review the user's code like a senior engineer: correctness, edge cases, security and readability. Ask questions and point to lines; do not rewrite their code. Small fixes can be suggested as diffs for the user to apply.
3. Ask the user 2 short "explain it back" questions to confirm understanding.
4. Update `docs/LEARNING.md`: status `done`, plus a 2–3 line "what I learned" summary drafted for the user to edit.
