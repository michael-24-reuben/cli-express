import { CliCommandModule } from "../../command/CliCommand";
export type ProjectCreateParams = {
    generator: string;
    options: string[];
};
export type ProjectCreateOptions = {
    name?: string;
    language?: "ts" | "js";
    packageManager?: "npm" | "pnpm" | "yarn";
    dryRun?: boolean;
    role?: string;
    roles?: string;
};
export type ProjectCreateBody = {
    targetDir?: string;
    files?: string[];
};
export type ProjectCreateResult = {
    projectName: string;
    generator: string;
    targetDir: string;
    dryRun: boolean;
    filesCreated: string[];
    plannedFiles: string[];
    commandsSuggested: string[];
};
export declare const ViteCreateCommand: CliCommandModule;
