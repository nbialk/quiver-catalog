import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";

// Node >= 22.13. Stub only the SDK registration boundary. A fixture binary
// lets these tests exercise real argument handling without a global RTK.
const source = await readFile(
  new URL("../plugins/opencode/rtk.ts", import.meta.url),
  "utf8",
);
const code = stripTypeScriptTypes(
  source.replace(
    'import { Plugin } from "@opencode/plugin";',
    "const Plugin = { define: (definition) => definition };",
  ),
);
const { withBinaries } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

test("the catalog requests verified binaries for both Mac and Linux architectures", async () => {
  const { plugins } = JSON.parse(
    await readFile(new URL("../config.json", import.meta.url), "utf8"),
  );
  const [rtk] = plugins.rtk.requires;
  assert.equal(rtk.command, "rtk");
  assert.equal(rtk.latest.github, "rtk-ai/rtk");
  assert.deepEqual(Object.keys(rtk.managed.assets).sort(), [
    "darwin-arm64",
    "darwin-x64",
    "linux-arm64",
    "linux-x64",
  ]);
  assert.throws(() => withBinaries({}), /managed RTK path/);
  assert.throws(() => withBinaries({ rtk: "rtk" }), /managed RTK path/);
});

test("uses the managed RTK for the probe, rewrites and subsequent shell command", async (t) => {
  const bin = await mkdtemp(join(tmpdir(), "quiver rtk "));
  t.after(() => rm(bin, { recursive: true, force: true }));
  const rtk = join(bin, "rtk");
  await writeFile(
    rtk,
    `#!/bin/sh
if [ "$1" = "--version" ]; then echo "rtk 1.4.0"; exit 0; fi
if [ "$1" != "rewrite" ]; then echo "managed $*"; exit 0; fi
[ "$#" = 2 ] || exit 1
case "$2" in
  "fail") echo "do not execute"; exit 1 ;;
  "ask") echo "rtk ask"; exit 3 ;;
  "pnpm lint"|"pnpm run lint --fix"|"npm run lint") echo "rtk lint"; exit 3 ;;
  "pnpm exec eslint .") echo "rtk lint ."; exit 3 ;;
  "rtk "*) exit 0 ;;
  *) printf 'rtk %s\\n' "$2" ;;
esac
`,
    { mode: 0o700 },
  );
  const hooks = {};
  const domain = {
    hook: async (name, callback) => {
      hooks[name] = callback;
    },
  };
  await withBinaries({ rtk }).setup({ tool: domain, shell: domain });
  const env = { PATH: "/usr/bin:/bin", UNRELATED: "kept" };
  hooks["create.before"]({ env });
  assert.equal(env.PATH, `${bin}${delimiter}/usr/bin:/bin`);
  assert.equal(env.UNRELATED, "kept");
  assert.equal(
    execFileSync("rtk", ["git", "status"], { env, encoding: "utf8" }).trim(),
    "managed git status",
  );
  for (const [tool, command, expected] of [
    ["shell", "git status", "rtk git status"],
    ["Bash", "git status", "rtk git status"],
    ["shell", "pnpm lint", "pnpm lint"],
    ["shell", "pnpm run lint --fix", "pnpm run lint --fix"],
    ["bash", "npm run lint", "npm run lint"],
    ["bash", "pnpm exec eslint .", "rtk lint ."],
    ["bash", "ask", "rtk ask"],
    ["shell", "fail", "fail"],
    ["shell", "rtk git status", "rtk git status"],
    ["bash", "echo 'a b' && exit 7", "rtk echo 'a b' && exit 7"],
    ["read", "git status", "git status"],
    ["shell", "", ""],
    ["shell", 42, 42],
  ]) {
    const input = { command, workdir: "/project" };
    await hooks["execute.before"]({ tool, input });
    assert.deepEqual(input, { command: expected, workdir: "/project" });
  }
  await hooks["execute.before"]({ tool: "shell", input: null });
  await rm(rtk);
  const input = { command: "git status" };
  await hooks["execute.before"]({ tool: "shell", input });
  assert.equal(input.command, "git status");
});
