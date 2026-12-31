// Makes phantom-cheats-video.mp4 and .srt. Run: node marketing/video/render.mjs
// "--stills <folder>" saves one picture of every scene instead.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const HERE = import.meta.dirname;
const ROOT = path.join(HERE, "../..");
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const stills = process.argv[2] === "--stills" ? path.resolve(process.argv[3]) : "";
const target = stills || path.join(HERE, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
const FOLDERS = ["marketing", "public"].map((name) => path.join(ROOT, name) + path.sep);
fs.mkdirSync(target, { recursive: true });

let chrome;
function finish(message) {
  console.log(message);
  chrome?.kill();
  process.exit(message.startsWith("ERROR") ? 1 : 0);
}

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  if (request.method === "POST") {
    const parts = [];
    request.on("data", (part) => parts.push(part)).on("end", () => {
      response.end();
      const body = Buffer.concat(parts);
      if (pathname === "/done") finish(body.toString());
      else fs.writeFileSync(path.join(target, path.basename(pathname)), body);
    });
    return;
  }
  const file = path.join(ROOT, decodeURIComponent(pathname));
  if (!FOLDERS.some((folder) => file.startsWith(folder)) || !fs.existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader("content-type", TYPES[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(response);
});

server.listen(0, "127.0.0.1", () => {
  const url = `http://localhost:${server.address().port}/marketing/video/render.html${stills ? "?stills=1" : ""}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "video-"));
  chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${profile}`, "--disable-background-timer-throttling", url], { stdio: "ignore" });
});
setTimeout(() => finish("ERROR timed out"), 9 * 60 * 1000);
