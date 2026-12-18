# React wrapper guidance

- Check [the MIT entry](src/index.mit.tsx) for public exports and [Community limits](README.md#community-vs-pro) for runtime support. Core types and docs also describe PRO features. Preserve edition warnings and intentional no-ops.
- Let the component manage the chart lifecycle. Pass tasks and links through its inputs. Avoid initializing a second chart on the same element or destroying the global Gantt instance.
- Follow the [quick start](README.md#quick-start) for the package CSS and container height. Use `Date` values or match the configured date format.
- The demo imports the source entry directly. Use `npm start` to try changes without rebuilding the package. See [Contributing](CONTRIBUTING.md) for checks.
