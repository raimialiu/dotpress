# @dotpress/validation Examples

Runnable examples demonstrating every feature of the `@dotpress/validation` package.

## Quick Start

```bash
# From the monorepo root
pnpm install
pnpm --filter @dotpress/validation build

# Run all examples
pnpm --filter @dotpress/validation-examples start

# Or run individually
pnpm --filter @dotpress/validation-examples start:basic
```

## Examples

| # | Script | What it covers |
|---|--------|----------------|
| 01 | `start:basic` | Define a validator, call `validate()`, inspect failures |
| 02 | `start:builtin` | Every built-in rule: string, numeric, format, comparison |
| 03 | `start:conditional` | `.when()`, `.unless()`, `When()`, `Unless()` — three approaches |
| 04 | `start:custom` | `.must()`, `PropertyValidator`, severity, factory functions |
| 05 | `start:nested` | `setValidator()` for objects, `ruleForEach()` for arrays |
| 06 | `start:async` | `mustAsync()`, `validate()` vs `validateSync()` |
| 07 | `start:error-handling` | `ValidationException`, `toResponse()`, `getErrorsByProperty()` |
| 08 | `start:mediatr` | `ValidationBehavior` in the MediatR pipeline |

## Standalone vs MediatR

Examples 01–07 use `@dotpress/validation` **standalone** — no MediatR dependency needed.

Example 08 shows the **bridge**: `ValidationBehavior` from `@dotpress/mediatr` plugs validators into the CQRS pipeline.
