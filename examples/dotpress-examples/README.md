# Dotpress Framework Examples

Runnable examples demonstrating how to build applications with the dotpress framework — from minimal to full-featured.

## Quick Start

```bash
# From the monorepo root
pnpm install
pnpm build   # or: pnpm --filter @dotpress/core --filter @dotpress/adapter-express --filter @dotpress/mediatr --filter @dotpress/validation --filter @dotpress/auth --filter @dotpress/swagger --filter @dotpress/jobs build

# Run any example
pnpm --filter @dotpress/examples start:minimal
```

## Examples

| # | Script | What it covers |
|---|--------|----------------|
| 01 | `start:minimal` | Bare minimum app — adapter + inline route handlers |
| 02 | `start:controllers` | `@Controller`, `@Get/@Post/@Put/@Delete`, `@FromBody/@FromRoute/@FromQuery`, action results |
| 03 | `start:di` | Dependency injection — Singleton, Scoped, Transient lifetimes, `@FromServices` |
| 04 | `start:plugins` | Custom plugins — full lifecycle (`onRegister`, `onBuild`, `onStart`, `onStop`), middleware |
| 05 | `start:cqrs` | MediatR CQRS — Commands, Queries, Notifications, Pipeline Behaviors |
| 06 | `start:validation` | Validation pipeline — `AbstractValidator` + `ValidationBehavior` in MediatR |
| 07 | `start:auth` | Authentication — JWT parsing, `@Authorize`, `@AllowAnonymous`, `ClaimsPrincipal` |
| 08 | `start:error-handling` | `ErrorOr<T>` pattern — `AppError`, `FromErrorOr`, `Problem`, railway-oriented errors |
| 09 | `start:full-api` | Everything combined — CQRS, validation, auth, swagger, jobs, CORS, controllers |

## Progression

The examples are ordered from simple to complex:

- **01-03**: Core framework (HTTP, controllers, DI)
- **04**: Plugin system
- **05-06**: CQRS + validation
- **07-08**: Auth + error handling
- **09**: Full production-like application

Each example runs on a different port (3001-3009) so you can run multiple simultaneously.
