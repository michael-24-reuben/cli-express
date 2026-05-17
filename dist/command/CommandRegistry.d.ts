import { CliCommandModule, CliCommandRegistrant } from "./CliCommand";
export declare class CommandRegistry {
    private readonly modules;
    register(module: CliCommandModule | CliCommandRegistrant): void;
    list(): Array<CliCommandModule | CliCommandRegistrant>;
}
