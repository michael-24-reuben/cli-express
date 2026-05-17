# Blockers

## Decisions Needed Before Implementation

1. Confirm exact query representation for command-head colon segments.

Decision:

```ts
req.query.command === "create"
```

Rejected alternative for the first implementation:

```ts
req.query.create === true
```

2. Confirm the stable param key for grouped captures.

Decision:

```ts
req.params.options = ["option1", "option2", "dry-run"]
```

Grouped captures use `options` as the stable runtime key and preserve the raw matched option segment names in order.

3. Confirm whether grouped option tokens should validate only option names or also parse typed option values.

Decision:

- route matcher validates names and captures raw segments
- middleware validates and coerces the typed `ProjectCreateParams` structure

4. Confirm route availability naming.

Decision:

- adopt `Enabled`, `Revoked`, and `Disabled` in the registry
- accept current lowercase metadata values only through a normalization adapter

5. Confirm whether unknown grouped segments should fail matching or remain in `remainingArgs`.

Decision:

- fail matching for unknown grouped option segments when the group declares an explicit union
