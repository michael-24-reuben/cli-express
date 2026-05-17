"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const index_1 = require("../../src/index");
(0, node_test_1.default)("router.execute merges CLI flags with programmatic body input", async () => {
    const router = (0, index_1.createDefaultRouter)();
    const result = await router.execute("project:create vite --name my-app --package-manager pnpm", {
        body: {
            targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
        },
    });
    strict_1.default.equal(result.ok, true);
    strict_1.default.equal(result.status, "success");
    strict_1.default.equal(result.code, 200);
    strict_1.default.equal(result.meta.commandId, "project.create");
    strict_1.default.equal(typeof result.meta.durationMs, "number");
    strict_1.default.deepEqual(result.data, {
        projectName: "my-app",
        generator: "vite",
        targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
        dryRun: true,
        plannedFiles: ["package.json", "index.html", "src/main.ts"],
        filesCreated: [],
        commandsSuggested: [
            "cd J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
            "pnpm install",
            "pnpm run dev",
        ],
    });
});
