export type CliPatternMatch = {
    params: Record<string, unknown>;
    query: Record<string, unknown>;
    consumed: number;
    remainingArgs: string[];
};
type ParamModifier = "required" | "optional" | "oneOrMore" | "zeroOrMore";
type ParamToken = {
    kind: "param";
    name: string;
    modifier: ParamModifier;
};
type GroupToken = {
    kind: "group";
    name: "options";
    allowed: string[];
    modifier: ParamModifier;
};
type TailToken = ParamToken | GroupToken | {
    kind: "literal";
    value: string;
};
export type CliCompiledPattern = {
    source: string;
    commandHead: string[];
    paramTail: TailToken[];
    match(tokens: string[]): CliPatternMatch | undefined;
};
export type CliRoutePatternDescription = {
    source: string;
    commandHead: string[];
    params: string[];
};
export declare function compileCliRoutePattern(pattern: string): CliCompiledPattern;
export declare function matchCliPattern(pattern: string, commandTokens: string[]): CliPatternMatch | undefined;
export declare function describeCliRoutePattern(pattern: string): CliRoutePatternDescription;
export declare function tokenizeCommandArgs(args: string[]): string[];
export {};
