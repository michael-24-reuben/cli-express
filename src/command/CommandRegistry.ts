import {CliCommandModule, CliCommandRegistrant} from "./CliCommand";

export class CommandRegistry {
    private readonly modules: Array<CliCommandModule | CliCommandRegistrant> = [];

    register(module: CliCommandModule | CliCommandRegistrant): void {
        this.modules.push(module);
    }

    list(): Array<CliCommandModule | CliCommandRegistrant> {
        return [...this.modules];
    }
}
