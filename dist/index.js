"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCliRouter = createCliRouter;
exports.createDefaultRouter = createDefaultRouter;
__exportStar(require("./command/CliCommand"), exports);
__exportStar(require("./command/CommandRegistry"), exports);
__exportStar(require("./generators/vite/ViteCreateCommand"), exports);
__exportStar(require("./middleware/Middleware"), exports);
__exportStar(require("./middleware/auth"), exports);
__exportStar(require("./output/renderers"), exports);
__exportStar(require("./platform/node"), exports);
__exportStar(require("./request/CliContext"), exports);
__exportStar(require("./request/CliRequest"), exports);
__exportStar(require("./request/CliResponse"), exports);
__exportStar(require("./router/CliRoute"), exports);
__exportStar(require("./router/CliRoutePattern"), exports);
__exportStar(require("./router/CliRouteRegistry"), exports);
__exportStar(require("./router/CliRouterListener"), exports);
__exportStar(require("./router/CliRouter"), exports);
__exportStar(require("./router/route-types"), exports);
const ViteCreateCommand_1 = require("./generators/vite/ViteCreateCommand");
const CliRouter_1 = require("./router/CliRouter");
function createCliRouter() {
    return new CliRouter_1.CliRouter();
}
function createDefaultRouter() {
    const router = createCliRouter();
    router.register("project", ViteCreateCommand_1.ViteCreateCommand);
    return router;
}
