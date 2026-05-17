# Blockers

Resolved during implementation.

## Decisions Needed Before Implementation

### Router method naming

Choose whether CLI route definitions should use:

```ts
router.command(...)
router.task(...)
router.generator(...)
```

or HTTP-like helpers:

```ts
router.get(...)
router.post(...)
```

Decision: implemented CLI-native `router.command(...)` for the MVP.

### Header/token naming

Choose whether the metadata should keep `headers` for compatibility with existing `RouteAuth`, or rename CLI auth metadata to `tokens`.

Decision: kept `headers` in metadata and request shape, documented as logical credential slots in CLI mode.

### Clipanion Integration Depth

Choose one:

1. Wrap Clipanion command classes around this router.
2. Generate Clipanion command classes from router definitions.
3. Use Clipanion only as inspiration and implement independent parsing.

Decision: implemented independent no-dependency parsing for the first MVP. The public registration shape still supports Clipanion-inspired module registration with `router.register(...)`.
