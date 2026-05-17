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

type TailToken = ParamToken | GroupToken | { kind: "literal"; value: string };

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

export function compileCliRoutePattern(pattern: string): CliCompiledPattern {
    const patternTokens = tokenizePattern(pattern);
    const tailStart = findTailStart(patternTokens, pattern);
    const commandHead = tailStart < 0 ? patternTokens : patternTokens.slice(0, tailStart);
    const paramTail = (tailStart < 0 ? [] : patternTokens.slice(tailStart)).map(parseTailToken);

    return {
        source: pattern,
        commandHead,
        paramTail,
        match(tokens) {
            return matchCompiledPattern(commandHead, paramTail, tokens);
        },
    };
}

export function matchCliPattern(pattern: string, commandTokens: string[]): CliPatternMatch | undefined {
    return compileCliRoutePattern(pattern).match(commandTokens);
}

export function describeCliRoutePattern(pattern: string): CliRoutePatternDescription {
    const compiled = compileCliRoutePattern(pattern);

    return {
        source: compiled.source,
        commandHead: [...compiled.commandHead],
        params: unique(compiled.paramTail.flatMap((token) => token.kind === "literal" ? [] : [token.name])),
    };
}

function matchCompiledPattern(
    commandHead: string[],
    paramTail: TailToken[],
    commandTokens: string[]
): CliPatternMatch | undefined {
    const params: Record<string, unknown> = {};
    const query: Record<string, unknown> = {};
    let cursor = 0;

    for (const headToken of commandHead) {
        const commandToken = commandTokens[cursor];

        if (!matchesHeadToken(headToken, commandToken)) {
            return undefined;
        }

        const command = commandFromHeadToken(headToken);
        if (command) {
            query.command = command;
        }

        cursor += 1;
    }

    for (const tailToken of paramTail) {
        if (tailToken.kind === "literal") {
            if (commandTokens[cursor] !== tailToken.value) {
                return undefined;
            }
            cursor += 1;
            continue;
        }

        if (tailToken.kind === "param") {
            const result = captureParam(tailToken, commandTokens, cursor);
            if (!result) {
                return undefined;
            }

            if (result.value !== undefined) {
                params[tailToken.name] = result.value;
            }
            cursor = result.cursor;
            continue;
        }

        const result = captureGroup(tailToken, commandTokens, cursor);
        if (!result) {
            return undefined;
        }

        params[tailToken.name] = result.value;
        cursor = result.cursor;
    }

    return {
        params,
        query,
        consumed: cursor,
        remainingArgs: commandTokens.slice(cursor),
    };
}

export function tokenizeCommandArgs(args: string[]): string[] {
    return args.flatMap((arg) => arg.split("/").filter(Boolean));
}

function tokenizePattern(pattern: string): string[] {
    return pattern.split(/[\/\s]+/).filter(Boolean);
}

function findTailStart(tokens: string[], pattern: string): number {
    if (/^\/+:[^/\s]+/.test(pattern.trim())) {
        return 0;
    }

    return tokens.findIndex((token, index) => index > 0 && token.startsWith(":"));
}

function parseTailToken(token: string): TailToken {
    if (!token.startsWith(":")) {
        return {kind: "literal", value: token};
    }

    const body = token.slice(1);
    const modifier = parseModifier(body);
    const unmodified = stripModifier(body);

    if (unmodified.startsWith("(") && unmodified.endsWith(")")) {
        return {
            kind: "group",
            name: "options",
            allowed: unmodified.slice(1, -1).split("|").filter(Boolean),
            modifier,
        };
    }

    return {
        kind: "param",
        name: unmodified,
        modifier,
    };
}

function parseModifier(value: string): ParamModifier {
    const last = value.at(-1);

    if (last === "?") {
        return "optional";
    }

    if (last === "+") {
        return "oneOrMore";
    }

    if (last === "*") {
        return "zeroOrMore";
    }

    return "required";
}

function stripModifier(value: string): string {
    return /[?+*]$/.test(value) ? value.slice(0, -1) : value;
}

function matchesHeadToken(patternToken: string, commandToken: string | undefined): boolean {
    if (commandToken === undefined) {
        return false;
    }

    if (patternToken.startsWith(":")) {
        const command = patternToken.slice(1);
        return commandToken === patternToken || commandToken === command;
    }

    return commandToken === patternToken;
}

function commandFromHeadToken(patternToken: string): string | undefined {
    if (patternToken.startsWith(":")) {
        return patternToken.slice(1);
    }

    const colonIndex = patternToken.lastIndexOf(":");

    return colonIndex >= 0 ? patternToken.slice(colonIndex + 1) : undefined;
}

function captureParam(
    token: ParamToken,
    commandTokens: string[],
    cursor: number
): { value?: unknown; cursor: number } | undefined {
    const remaining = commandTokens.slice(cursor);

    if (token.modifier === "optional") {
        return {
            value: remaining[0],
            cursor: remaining[0] === undefined ? cursor : cursor + 1,
        };
    }

    if (token.modifier === "oneOrMore" || token.modifier === "zeroOrMore") {
        if (token.modifier === "oneOrMore" && remaining.length === 0) {
            return undefined;
        }

        return {
            value: remaining,
            cursor: commandTokens.length,
        };
    }

    if (remaining[0] === undefined) {
        return undefined;
    }

    return {
        value: remaining[0],
        cursor: cursor + 1,
    };
}

function captureGroup(
    token: GroupToken,
    commandTokens: string[],
    cursor: number
): { value: string[]; cursor: number } | undefined {
    const captures: string[] = [];
    let nextCursor = cursor;

    while (nextCursor < commandTokens.length) {
        const candidate = commandTokens[nextCursor];

        if (!token.allowed.includes(candidate)) {
            return undefined;
        }

        captures.push(candidate);
        nextCursor += 1;

        if (token.modifier === "optional") {
            break;
        }
    }

    if (token.modifier === "required" && captures.length !== 1) {
        return undefined;
    }

    if (token.modifier === "oneOrMore" && captures.length === 0) {
        return undefined;
    }

    if (token.modifier === "optional" && captures.length > 1) {
        return undefined;
    }

    return {
        value: captures,
        cursor: nextCursor,
    };
}

function unique(values: string[]): string[] {
    return Array.from(new Set(values));
}
