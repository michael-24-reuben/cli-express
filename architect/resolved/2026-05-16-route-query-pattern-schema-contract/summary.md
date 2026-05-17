# Summary

The route query pattern schema contract is resolved. `router.schema()` now returns route documents that can describe query entries as either ordinary strings or `{ query, pattern }` bindings, with `project.create` documenting the path-derived `command` and `name` selectors. Runtime execution still keeps params and query separate, and leading slash routes such as `/:command/:name/...` now stay in params so schema authors can choose that model explicitly. Verification passed with `npm test`.
