# Contributing to DHTMLX Gantt for React

This repository is generated from the main Gantt source tree at release time. Maintainers review proposals here and apply accepted changes in that tree. Each release replaces the generated files, so we cannot merge pull requests directly here.

## Report a bug

Search [existing issues](https://github.com/DHTMLX/react-gantt-community/issues) first. If you find a new problem, reduce it to a change in [the demo](demo/main.tsx) or a small app based on the [quick start](README.md#quick-start).

- Include the output of `npm ls @dhtmlx/react-gantt-community dhtmlx-gantt react react-dom` from your app, plus the browser and OS.
- Provide the task and link data, relevant configuration and exact steps. Use fictional data and remove credentials.
- Describe what you expected and what happened. Include console errors or edition warnings. For update problems, show the data before and after the edit.

For integration questions, use the [Gantt forum](https://forum.dhtmlx.com/c/gantt).

## Work on the wrapper

Follow [Build from source](README.md#build-from-source) to install dependencies. Start at [the public entry point](src/index.mit.tsx) to see which components and types the package exports. The chart engine comes from `dhtmlx-gantt`.

The demo imports the source entry directly. Use `npm start` to try changes without rebuilding the package.

Run these checks from the repository root before submitting a change.

```sh
npm run lint
npm test
npm run build
npm run typecheck
npm run build:demo
```

`npm test` runs Vitest. Add a regression test alongside [the wrapper tests](test/mit). Build before type checking because [the consumer check](test/consumer.ts) imports the built library. Run `npm start` and repeat the reproduction steps in the demo to check rendering and interaction.

## Propose a change

Discuss the change in an issue first. Check the [Community scope](README.md#community-vs-pro) and keep the patch focused on the wrapper. Link the issue in your pull request, explain the behavior change and list the checks you ran. Include a test or a reproducible demo. Leave generated builds and dependency folders out of the patch.
