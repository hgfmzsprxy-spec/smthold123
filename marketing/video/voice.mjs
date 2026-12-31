// Reads script.json aloud with the Kokoro voice model and saves one WAV file per line in voice/.
// Needs a folder where "npm install kokoro-js" was run:
//   $env:KOKORO_DIR = "C:\path\to\folder"; node marketing/video/voice.mjs [voice] [speed]
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = process.env.KOKORO_DIR;
if (!dir) throw new Error("Set KOKORO_DIR to the folder with kokoro-js");
const [voice = "am_michael", speed = "1"] = process.argv.slice(2);
const load = (name) => import(pathToFileURL(createRequire(path.join(dir, "x.js")).resolve(name)).href);

const { env } = await load("@huggingface/transformers");
const { KokoroTTS } = await load("kokoro-js");
(env ?? (await load("@huggingface/transformers")).default.env).cacheDir = path.join(dir, "models");

const model = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
const folder = path.join(import.meta.dirname, "voice");
fs.mkdirSync(folder, { recursive: true });
/** Length of the speech in seconds, without the silence around it. */
function spoken({ audio, sampling_rate }) {
  const loud = audio.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * 0.05;
  return (audio.findLastIndex((v) => Math.abs(v) > loud) - audio.findIndex((v) => Math.abs(v) > loud)) / sampling_rate;
}
// Each phrase is also said on its own, only to learn how long it takes: render.html times the captions with it.
const timing = {};
for (const line of JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "script.json"), "utf8"))) {
  const sound = await model.generate((line.say || line.text).replaceAll("|", " "), { voice, speed: Number(speed) });
  await sound.save(path.join(folder, `${line.scene}.wav`));
  timing[line.scene] = [];
  for (const phrase of (line.say || line.text).split("|")) timing[line.scene].push(Number(spoken(await model.generate(phrase, { voice, speed: Number(speed) })).toFixed(3)));
  console.log(line.scene.padEnd(8), (sound.audio.length / sound.sampling_rate).toFixed(2) + "s", sound.sampling_rate);
}
fs.writeFileSync(path.join(folder, "timing.json"), JSON.stringify(timing, null, 1));
