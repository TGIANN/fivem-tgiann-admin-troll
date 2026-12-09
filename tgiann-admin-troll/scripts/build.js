//@ts-check

import { readFile, writeFile } from "fs/promises";
import { exists, exec, getFiles } from "./utils.js";
import { createBuilder, createFxmanifest } from "@communityox/fx-utils";

// fxmanifest.lua holds the version (release tools write it there); copy it into
// package.json so the regenerated manifest keeps it.
if (await exists("./fxmanifest.lua")) {
  const version = (await readFile("fxmanifest.lua", "utf8")).match(/^\s*version\s*\(?\s*['"]([^'"]+)['"]/m)?.[1];
  const pkg = await readFile("package.json", "utf8");
  if (version) await writeFile("package.json", pkg.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`));
}

const watch = process.argv.includes("--watch");
const web = await exists("./web");
const dropLabels = ["$BROWSER"];

if (!watch) dropLabels.push("$DEV");

createBuilder(
  watch,
  {
    keepNames: true,
    legalComments: "inline",
    bundle: true,
    treeShaking: true,
  },
  [
    {
      name: "server",
      options: {
        platform: "node",
        target: ["node22"],
        format: "cjs",
        dropLabels: [...dropLabels, "$CLIENT"],
      },
    },
    {
      name: "client",
      options: {
        platform: "browser",
        target: ["es2021"],
        format: "iife",
        dropLabels: [...dropLabels, "$SERVER"],
      },
    },
  ],
  async (outfiles) => {
    // Build the UI first so its files are in dist/web when the manifest lists them.
    if (web && !watch) await exec("cd ./web && vite build");

    const files = await getFiles("dist/web", "static", "locales");
    await createFxmanifest({
      client_scripts: [outfiles.client],
      server_scripts: [outfiles.server],
      files: ["locales/*.json", ...files],
      dependencies: ["/server:13068", "/onesync", "tgiann-admin-troll-assets"],
      metadata: {
        ui_page: "dist/web/index.html",
        node_version: "22",
      },
    });
  }
);

if (web && watch) await exec("cd ./web && vite build --watch");
