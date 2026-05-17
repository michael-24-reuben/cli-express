# Verification

## Commands

```txt
npm test
```

## Result

`npm test` completed successfully. The command ran `npm run build` and then `node --test test/scripts/cli-express.test.js`.

The test suite reported:

```txt
1..16
# tests 16
# pass 16
# fail 0
```

## Coverage Added

- `router.schema()` emits mixed string and object query entries.
- Plain string query entries are still supported.
- The default `project.create` schema includes path-bound query binding objects.
- Leading slash params remain route params and do not become command-head query bindings.
