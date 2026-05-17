# Summary

The `CliRouter` redesign is complete for the tracked-runtime objective. The router now uses registry-backed route records, compiled command patterns, command-head query capture, grouped `params.options`, normalized availability, CLI-native access checks, structured middleware/handler failure handling, route stats, trace metadata, and completion listeners. Verification passed with `npm run build` and `npm test` covering 13 focused cases.
