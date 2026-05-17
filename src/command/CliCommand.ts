import { CliRouter } from "../router/CliRouter";

export interface CliCommandModule {
  register(router: CliRouter): void;
}

export type CliCommandRegistrant = (router: CliRouter) => void;
