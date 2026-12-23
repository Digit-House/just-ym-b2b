# Build Tooling

## Rules

- No test script in package.json; run tests with `node --test <file>.test.ts` (#node-test-relative-imports)

## Node test files need relative imports

_Convention_

`node --test` does not resolve the `@/` alias, so test files and the modules they load must import relative paths, such as `../ticketCalendar.ts`. Run one file at a time (src: handoff, 2026-12-23; package.json not re-read).
