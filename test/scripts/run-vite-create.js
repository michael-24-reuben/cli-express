const {createDefaultRouter, runFromArgv} = require("../../dist");

async function main() {
    const router = createDefaultRouter();
    const argv = process.argv.slice(2);

    if (argv.length === 0) {
        console.log("Usage: node test/scripts/run-vite-create.js project:create <generator> <option-segment...> [flags]");
        console.log("Example: node test/scripts/run-vite-create.js project:create vite option1 dry-run --name my-app");
        return;
    }

    await runFromArgv(router, {argv});
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

