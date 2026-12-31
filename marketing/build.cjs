// Renders banner.html to phantom-cheats-banner.png and .webp. Run: node marketing/build.cjs
const sharp = require("sharp");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const IMAGES = path.join(__dirname, "../public/images");
const ASSETS = path.join(__dirname, "assets");
const PAGE = path.join(__dirname, "banner.html");
const OUT = path.join(__dirname, "phantom-cheats-banner");
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const WIDTH = 654;
const SCALE = 2;

// Corners of the product box, as fractions of the artwork. It stands in the same place in every picture.
const BOX = [[0.3585, 0.1285], [0.3987, 0.1125], [0.6480, 0.1306], [0.6480, 0.8895], [0.3987, 0.8995], [0.3585, 0.8905]];

async function cutBox(file, name) {
  const { width, height } = await sharp(file).metadata();
  const points = BOX.map(([x, y]) => `${x * width},${y * height}`).join(" ");
  const mask = Buffer.from(`<svg width="${width}" height="${height}"><polygon points="${points}"/></svg>`);
  const cut = await sharp(file).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const left = Math.floor(0.3585 * width);
  const top = Math.floor(0.1125 * height);
  await sharp(cut)
    .extract({ left, top, width: Math.ceil(0.648 * width) - left, height: Math.ceil(0.8995 * height) - top })
    .resize({ height: 1100 })
    .webp({ quality: 92 })
    .toFile(path.join(ASSETS, `box-${name}.webp`));
}

const crop = (file, region, name) =>
  sharp(path.join(IMAGES, file)).extract(region).webp({ quality: 95 }).toFile(path.join(ASSETS, `${name}.webp`));

(async () => {
  fs.mkdirSync(ASSETS, { recursive: true });
  for (const name of ["fortnite", "cod", "apex-legends", "arc-raiders", "rob-run", "perm-spoofer", "temp-spoofer"]) {
    await cutBox(path.join(IMAGES, `boxes-hd/${name}.webp`), name);
  }
  await cutBox(path.join(IMAGES, "aim-assist.png"), "aim-assist");
  await crop("hero_banner.png", { left: 1120, top: 0, width: 1440, height: 1034 }, "hero");
  await crop("secondary-images/fortnite1.png", { left: 1126, top: 202, width: 762, height: 508 }, "menu-aimbot");
  await crop("secondary-images/fortnite2.png", { left: 1070, top: 351, width: 760, height: 507 }, "menu-visuals");

  await crop("boxes-hd/fortnite.webp", { left: 2250, top: 0, width: 1053, height: 1872 }, "art");

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "banner-"));
  const shot = path.join(profile, "shot.png");
  execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    `--user-data-dir=${profile}`, `--force-device-scale-factor=${SCALE}`, `--window-size=${WIDTH},2600`,
    "--virtual-time-budget=8000", `--screenshot=${shot}`, pathToFileURL(PAGE).href,
  ], { stdio: "ignore" });

  // The page is shorter than the window: cut the plain background under it.
  const image = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = image.info;
  const isPlain = (y) => {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * channels;
      if (image.data[at] !== 0x0f || image.data[at + 1] !== 0x10 || image.data[at + 2] !== 0x16) return false;
    }
    return true;
  };
  let end = height;
  while (end > 1 && isPlain(end - 1)) end--;
  const page = () => sharp(shot).extract({ left: 0, top: 0, width: Math.min(width, WIDTH * SCALE), height: end });
  await page().png({ compressionLevel: 9 }).toFile(`${OUT}.png`);
  await page().webp({ quality: 92 }).toFile(`${OUT}.webp`);
  console.log("size", width, end);
})();
