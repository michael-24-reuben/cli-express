# Todo

- [x] Create `CliRouteRegistry` and move duplicate-id checks plus route stats into it.
- [x] Remove HTTP-only references from `CliRouter`.
- [x] Normalize route availability states to `Enabled` / `Revoked` / `Disabled`, with lowercase metadata accepted through an adapter.
- [x] Add a compiled route-pattern module.
- [x] Implement command-head versus parameter-tail parsing.
- [x] Implement required, optional, and variadic param modifiers.
- [x] Implement grouped option captures for `:(option1|option2)+`, `*`, and `?`.
- [x] Decide the stable runtime key for grouped captures: `req.params.options = ["option1", "option2", "dry-run"]`.
- [x] Merge pattern-derived query state with parsed flag query state.
- [x] Add CLI-native access enforcement.
- [x] Add listener support.
- [x] Add route-completion stats support.
- [x] Update `ViteCreateCommand` to use the redesigned grammar.
- [x] Add broader tests for optional params, `*` and `?` grouped captures, middleware behavior, alias matching, and handler errors.
- [x] Run `npm run build`.
