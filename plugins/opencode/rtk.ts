import { execFile } from "node:child_process";
import { delimiter, dirname, isAbsolute } from "node:path";
import { promisify } from "node:util";
import { Plugin } from "@opencode/plugin";

const exec = promisify(execFile);
const limits = { timeout: 5000, maxBuffer: 1024 * 1024 };

// RTK may request a permission check (exit 3) and still supply a rewrite.
// OpenCode evaluates permissions on the actual rewritten command.
async function rewrite(binary: string, command: string): Promise<string> {
  try {
    const { stdout } = await exec(binary, ["rewrite", command], limits);
    return stdout.trim();
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 3 &&
      "stdout" in error &&
      typeof error.stdout === "string"
    )
      return error.stdout.trim();
    return "";
  }
}

const adapter = (binary: string) =>
  Plugin.define({
    id: "rtk",
    async setup(ctx) {
      try {
        await exec(binary, ["--version"], limits);
      } catch {
        console.warn("[rtk] RTK unavailable. Run quiver-cli sync --install.");
        return;
      }

      // `rtk rewrite` emits commands like `rtk git status`. Resolve them to
      // the same binary as the probe and rewrite, even with Homebrew on PATH.
      if (isAbsolute(binary)) {
        const bin = dirname(binary);
        if (bin.includes(delimiter))
          throw new Error("Invalid RTK bin directory");
        await ctx.shell.hook("create.before", ({ env }) => {
          const path = env.PATH ?? process.env.PATH;
          env.PATH = path ? `${bin}${delimiter}${path}` : bin;
        });
      }

      await ctx.tool.hook("execute.before", async ({ tool, input }) => {
        if (!["shell", "bash"].includes(tool.toLowerCase())) return;
        if (!input || typeof input !== "object" || !("command" in input))
          return;
        const { command } = input;
        if (typeof command !== "string" || !command.trim()) return;
        const result = await rewrite(binary, command);
        // RTK 1.4 can replace a workspace's lint script with a direct ESLint
        // invocation, skipping the package manager and its configured tasks.
        if (
          /\b(?:pnpm\s+(?:run\s+)?|npm\s+run\s+)lint(?:\s|$)/.test(command) &&
          /\brtk\s+lint(?:\s|$)/.test(result)
        )
          return;
        if (result) input.command = result;
      });
    },
  });

export const withBinaries = (paths: Readonly<Record<string, string>>) => {
  if (!paths.rtk || !isAbsolute(paths.rtk))
    throw new Error("Expected a managed RTK path");
  return adapter(paths.rtk);
};

// Older Quiver installations still load the adapter directly.
export default adapter("rtk");
