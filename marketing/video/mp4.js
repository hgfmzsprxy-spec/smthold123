// Puts encoded H.264 and AAC chunks into one MP4 file, with the index first so it starts playing at once.
const u8 = (...v) => Uint8Array.from(v);
const u16 = (...v) => Uint8Array.from(v.flatMap((n) => [n >>> 8, n & 255]));
const u32 = (...v) => {
  const out = new Uint8Array(v.length * 4), view = new DataView(out.buffer);
  v.forEach((n, i) => view.setUint32(i * 4, n));
  return out;
};
const str = (s) => new TextEncoder().encode(s);
const join = (parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const box = (type, ...parts) => { const body = join(parts); return join([u32(body.length + 8), str(type), body]); };
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
const TIMESCALE = 1000;

function track({ id, handler, name, header, entry, chunks, groups, timescale, step, width = 0, height = 0 }) {
  const length = chunks.length * step, keys = chunks.flatMap((c, i) => (c.key ? [i + 1] : []));
  const stbl = box("stbl",
    box("stsd", u32(0, 1), entry),
    box("stts", u32(0, 1, chunks.length, step)),
    ...(handler === "vide" ? [box("stss", u32(0, keys.length, ...keys))] : []),
    box("stsc", u32(0, groups.length), ...groups.map((x, i) => u32(i + 1, x.count, 1))),
    box("stsz", u32(0, 0, chunks.length), u32(...chunks.map((c) => c.data.length))),
    box("stco", u32(0, groups.length), u32(...groups.map((x) => x.offset))));
  return box("trak",
    box("tkhd", u32(3, 0, 0, id, 0, Math.round((length / timescale) * TIMESCALE), 0, 0), u16(0, 0, handler === "soun" ? 0x100 : 0, 0), MATRIX, u32(width * 65536, height * 65536)),
    box("mdia",
      box("mdhd", u32(0, 0, 0, timescale, length), u16(0x15c7, 0)), // language: eng
      box("hdlr", u32(0, 0), str(handler), u32(0, 0, 0), str(name + "\0")),
      box("minf", header, box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))), stbl)));
}

export function muxMp4({ video, sound, videoConfig, soundConfig, width, height, fps, rate }) {
  const avcC = new Uint8Array(videoConfig.description), asc = new Uint8Array(soundConfig.description);
  const videoEntry = box("avc1", u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(width, height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box("avcC", avcC));
  const config = join([u8(0x40, 0x15, 0, 0, 0), u32(192000, 160000), u8(5, asc.length), asc]);
  const es = join([u16(2), u8(0, 4, config.length), config, u8(6, 1, 2)]);
  const soundEntry = box("mp4a", u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(rate * 65536), box("esds", u32(0), u8(3, es.length), es));

  // One second of picture, then one second of sound, and so on.
  const split = (chunks, perSecond) => {
    const groups = [];
    chunks.forEach((c, i) => { const n = Math.floor(i / perSecond); (groups[n] ??= { list: [], count: 0, offset: 0 }).list.push(c); groups[n].count++; });
    return groups;
  };
  const vg = split(video, fps), sg = split(sound, rate / 1024);
  const order = [];
  for (let i = 0; i < Math.max(vg.length, sg.length); i++) for (const x of [vg[i], sg[i]]) if (x) order.push(x);

  const ftyp = box("ftyp", str("isom"), u32(0x200), str("isomiso2avc1mp41"));
  const seconds = Math.max(video.length / fps, (sound.length * 1024) / rate);
  const moov = () => box("moov",
    box("mvhd", u32(0, 0, 0, TIMESCALE, Math.round(seconds * TIMESCALE), 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, 3)),
    track({ id: 1, handler: "vide", name: "Video", header: box("vmhd", u32(1, 0, 0)), entry: videoEntry, chunks: video, groups: vg, timescale: fps * 1000, step: 1000, width, height }),
    track({ id: 2, handler: "soun", name: "Sound", header: box("smhd", u32(0, 0)), entry: soundEntry, chunks: sound, groups: sg, timescale: rate, step: 1024 }));

  let at = ftyp.length + moov().length + 8;
  for (const x of order) { x.offset = at; at += x.list.reduce((n, c) => n + c.data.length, 0); }
  const data = order.flatMap((x) => x.list.map((c) => c.data));
  return join([ftyp, moov(), u32(data.reduce((n, d) => n + d.length, 8)), str("mdat"), ...data]);
}
