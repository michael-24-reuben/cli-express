export * from "./command/CliCommand";
export * from "./command/CommandRegistry";
export * from "./generators/vite/ViteCreateCommand";
export * from "./middleware/Middleware";
export * from "./middleware/auth";
export * from "./output/renderers";
export * from "./platform/node";
export * from "./request/CliContext";
export * from "./request/CliRequest";
export * from "./request/CliResponse";
export * from "./router/CliRoute";
export * from "./router/CliRoutePattern";
export * from "./router/CliRouteRegistry";
export * from "./router/CliRouterListener";
export * from "./router/CliRouter";
export * from "./router/route-types";
export {CliRegisterOptions} from "./router/cli-records.js";
export {AnyCliRoute, CliRouteMatch} from "./router/cli-records.js";
export {CliExecuteOptions} from "./router/cli-records.js";

import { ViteCreateCommand } from "./generators/vite/ViteCreateCommand";
import { CliRouter } from "./router/CliRouter";

export function createCliRouter(): CliRouter {
  return new CliRouter();
}

export function createDefaultRouter(): CliRouter {
  const router = createCliRouter();
  router.register("project", ViteCreateCommand);
  return router;
}
