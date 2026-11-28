import { copyFile, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const siteDirectory = path.resolve(scriptDirectory, "..");
const releasesFile = path.join(siteDirectory, "src/data/releases.ts");
const contentDirectory = path.join(siteDirectory, "src/content");
const buildIndex = path.join(siteDirectory, "dist/index.html");
const routePrefix = path.join(siteDirectory, "dist/changelogs");

const releasesSource = await readFile(releasesFile, "utf8");
const versions = [...releasesSource.matchAll(/\bversion:\s*"(\d+\.\d+\.\d+)"/g)].map((match) => match[1]);
const contentFiles = new Set(await readdir(contentDirectory));

if (versions.length === 0) {
    throw new Error("No release versions were found in changelog-site/src/data/releases.ts.");
}

for (const version of versions) {
    if (!contentFiles.has(`${version}.md`)) {
        throw new Error(`Missing changelog content file for version ${version}.`);
    }

    const routeDirectory = path.join(routePrefix, version);
    await mkdir(routeDirectory, { recursive: true });
    await copyFile(buildIndex, path.join(routeDirectory, "index.html"));
}

await mkdir(routePrefix, { recursive: true });
await copyFile(buildIndex, path.join(routePrefix, "index.html"));
await copyFile(buildIndex, path.join(siteDirectory, "dist/404.html"));

console.log(`Generated static changelog routes for ${versions.length} release(s).`);
