//@ts-check

import { readFile } from "fs/promises";
import { exists, exec, getFiles } from "./utils.js";
import { createBuilder, createFxmanifest } from "@communityox/fx-utils";

// fxmanifest.lua holds the version (release tools write it there); keep it when the manifest is
// regenerated. Without a manifest the version comes from package.json.
const version = (await exists("./fxmanifest.lua"))
  ? (await readFile("fxmanifest.lua", "utf8")).match(/^\s*version\s*\(?\s*['"]([^'"]+)['"]/m)?.[1]
  : undefined;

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
    // The UI output is listed by glob: the manifest is the same whether or not vite has run yet (watch mode).
    const files = await getFiles("static", "locales");
    await createFxmanifest({
      client_scripts: [outfiles.client],
      server_scripts: [outfiles.server],
      files: ["locales/*.json", "dist/web/*", "dist/web/assets/*", ...files],
      dependencies: ["/server:13068", "/onesync", "tgiann-admin-troll-assets"],
      metadata: {
        ...(version ? { version } : {}),
        ui_page: "dist/web/index.html",
        node_version: "22",
      },
    });

    if (web && !watch) await exec("cd ./web && vite build");
  }
);

if (web && watch) await exec("cd ./web && vite build --watch");
