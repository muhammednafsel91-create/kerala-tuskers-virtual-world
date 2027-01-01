import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.get("/api/optional-model", (_req, res) => {
  const candidates = [
    { fsPath: path.join(__dirname, "ktfc_character_casual.glb"), url: "./ktfc_character_casual.glb" },
    { fsPath: path.join(__dirname, "assets", "models", "ktfc_character_casual.glb"), url: "./assets/models/ktfc_character_casual.glb" },
  ];
  const found = candidates.find((c) => fs.existsSync(c.fsPath));
  res.setHeader("Cache-Control", "no-store");
  res.json({ characterGlb: found ? found.url : null });
});

const BLOCKED_PREFIXES = ["/node_modules", "/.github", "/.git"];
const BLOCKED_FILES = new Set([
  "/server.js",
  "/package.json",
  "/package-lock.json",
  "/metadata.json",
]);

app.use((req, res, next) => {
  let cleanPath;
  try {
    cleanPath = path.posix.normalize(decodeURIComponent(req.path));
  } catch {
    return res.status(400).end();
  }
  if (
    BLOCKED_FILES.has(cleanPath) ||
    BLOCKED_PREFIXES.some((prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`))
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(
  express.static(path.join(__dirname, "public"), {
    dotfiles: "ignore",
    setHeaders(res, filePath) {
      if (filePath.endsWith(".glb")) {
        res.setHeader("Content-Type", "model/gltf-binary");
      }
    },
  }),
);

app.use(
  express.static(__dirname, {
    dotfiles: "ignore",
    index: "index.html",
    setHeaders(res, filePath) {
      if (filePath.endsWith("service-worker.js")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.endsWith(".glb")) {
        res.setHeader("Content-Type", "model/gltf-binary");
      }
    },
  }),
);

// SPA fallback only for extension-less GET routes so missing assets return 404.
app.use((req, res, next) => {
  if (req.method === "GET" && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  next();
});

app.listen(PORT, HOST, () => {
  console.log(`KERALA TUSKERS FC Virtual World running at http://${HOST}:${PORT}`);
});
