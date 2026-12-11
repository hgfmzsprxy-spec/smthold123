"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export default function WebRadarClient({ initialHash }) {
  const [hash, setHash] = useState(initialHash ? initialHash.toUpperCase() : "");
  const [status, setStatus] = useState("idle"); // idle | connecting | connected | error
  const [errorMsg, setErrorMsg] = useState("");
  const iframeRef = useRef(null);
  const channelRef = useRef(null);
  const gotDataRef = useRef(false);
  const autoConnected = useRef(false);

  useEffect(() => {
    if (initialHash && !autoConnected.current) {
      autoConnected.current = true;
      connect(initialHash.toUpperCase());
    }
  }, [initialHash]);

  async function connect(h) {
    if (!h || !SUPABASE_URL || !SUPABASE_ANON_KEY) return;
    setStatus("connecting");
    setErrorMsg("");
    gotDataRef.current = false;

    console.log("[WebRadar] connecting hash:", h);
    console.log("[WebRadar] supabase url:", SUPABASE_URL);

    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      realtime: { params: { eventsPerSecond: 100 } },
    });

    // validate hash exists in database
    console.log("[WebRadar] querying radar_sessions for hash...");
    const { data: row, error } = await sb
      .from("radar_sessions")
      .select("hash")
      .eq("hash", h)
      .maybeSingle();

    console.log("[WebRadar] query result:", { row, error });

    if (error || !row) {
      setStatus("error");
      setErrorMsg(error ? "DB error: " + error.message : "Invalid hash or host is offline");
      console.error("[WebRadar] hash validation failed:", error);
      return;
    }

    console.log("[WebRadar] hash valid, starting poll + realtime...");

    // poll database as primary data source (reliable)
    let pollActive = true;
    const pollInterval = setInterval(async () => {
      if (!pollActive) return;
      try {
        const { data: r } = await sb
          .from("radar_sessions")
          .select("data")
          .eq("hash", h)
          .maybeSingle();
        if (r && r.data) {
          if (!gotDataRef.current) {
            gotDataRef.current = true;
            console.log("[WebRadar] first poll data:", JSON.stringify(r.data).substring(0, 500));
            console.log("[WebRadar] players count:", r.data.players ? r.data.players.length : "no players key");
          }
          const frame = iframeRef.current;
          if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage({ type: "radar_frame", data: r.data }, "*");
          }
        }
      } catch (e) {
        console.error("[WebRadar] poll error:", e);
      }
    }, 100);

    // also try realtime subscription as bonus (lower latency if it works)
    const ch = sb.channel("radar-watch-" + h).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "radar_sessions", filter: "hash=eq." + h },
      (payload) => {
        console.log("[WebRadar] realtime update received");
        const frame = iframeRef.current;
        if (frame && frame.contentWindow && payload.new && payload.new.data) {
          frame.contentWindow.postMessage({ type: "radar_frame", data: payload.new.data }, "*");
        }
      }
    ).subscribe((st) => {
      console.log("[WebRadar] subscription status:", st);
    });

    setStatus("connected");
    channelRef.current = { ch, pollInterval, stop: () => { pollActive = false; clearInterval(pollInterval); ch.unsubscribe(); } };
  }

  function handleSubmit(e) {
    e.preventDefault();
    const h = hash.trim().toUpperCase();
    if (h.length < 4) { setErrorMsg("Hash too short"); setStatus("error"); return; }
    connect(h);
  }

  const radarHTML = buildRadarHTML();

  if (status !== "connected") {
    return (
      <div style={{
        position: "fixed", inset: 0, background: "#0a0a0f",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'Unbounded', sans-serif",
      }}>
        <form onSubmit={handleSubmit} style={{
          background: "rgba(18,18,24,0.92)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 14, padding: "40px 48px", textAlign: "center",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          backdropFilter: "blur(16px)",
        }}>
          <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 700, marginBottom: 8, letterSpacing: 1 }}>
            Web Radar
          </h1>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 24 }}>
            Enter the hash code from the cheat host
          </p>
          <input
            type="text"
            value={hash}
            onChange={(e) => setHash(e.target.value.toUpperCase())}
            placeholder="HASH CODE"
            maxLength={12}
            autoFocus
            disabled={status === "connecting"}
            style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8, padding: "12px 20px", color: "#fff", fontSize: 18,
              fontFamily: "'Unbounded', monospace", textAlign: "center", letterSpacing: 4,
              outline: "none", width: 260, display: "block", marginBottom: 16,
              opacity: status === "connecting" ? 0.5 : 1,
            }}
          />
          {status === "connecting" ? (
            <div style={{ color: "#17c964", fontSize: 12, marginBottom: 12 }}>
              Connecting...
            </div>
          ) : null}
          {status === "error" && errorMsg ? (
            <div style={{ color: "#ef4444", fontSize: 11, marginBottom: 12 }}>
              {errorMsg}
            </div>
          ) : null}
          <button type="submit" disabled={status === "connecting"} style={{
            background: status === "connecting" ? "#555" : "#17c964",
            border: "none", borderRadius: 8, padding: "10px 32px",
            color: status === "connecting" ? "#999" : "#000",
            fontSize: 13, fontWeight: 700, fontFamily: "'Unbounded', sans-serif",
            cursor: status === "connecting" ? "wait" : "pointer", letterSpacing: 1,
          }}>
            {status === "connecting" ? "CONNECTING..." : "CONNECT"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      srcDoc={radarHTML}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: "none" }}
      sandbox="allow-scripts allow-same-origin"
    />
  );
}

function buildRadarHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Web Radar</title>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@400;700&family=Geist:wght@400;500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:#0a0a0f;--surface:rgba(18,18,24,0.85);--border:rgba(255,255,255,0.06);--text:#e2e2e2;--muted:rgba(255,255,255,0.35);--muted-2:rgba(255,255,255,0.25);--success:#17c964;--danger:#ef4444}
html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--text);font-family:'Unbounded',sans-serif;user-select:none}
#nav{position:fixed;top:0;left:0;right:0;height:52px;background:var(--surface);backdrop-filter:blur(16px);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 16px;z-index:100;gap:12px}
.nav-brand{font-size:13px;font-weight:700;letter-spacing:1px;color:#fff}
.nav-pill{font-size:10px;padding:3px 10px;border-radius:6px;border:1px solid var(--border);color:var(--muted);font-family:'Unbounded',sans-serif;white-space:nowrap}
.nav-pill.status{margin-left:auto}
.nav-pill.status.on{color:var(--success);border-color:rgba(23,201,100,0.18);background:rgba(23,201,100,0.06)}
.nav-pill.status.off{color:var(--danger);border-color:rgba(239,68,68,0.18);background:rgba(239,68,68,0.06)}
.nav-pill.pos{color:var(--success);border-color:rgba(23,201,100,0.18);background:rgba(23,201,100,0.06);font-variant-numeric:tabular-nums}
#sidebar{position:fixed;top:52px;left:0;bottom:0;width:240px;background:var(--surface);backdrop-filter:blur(16px);border-right:1px solid var(--border);overflow-y:auto;z-index:90;display:flex;flex-direction:column}
.sb-sec{border-bottom:1px solid var(--border)}
.sec-top{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;cursor:pointer;font-size:11px;font-weight:600;color:var(--text);letter-spacing:0.5px}
.sec-top .arr{font-size:8px;color:var(--muted);transition:transform 0.2s}
.sb-sec.open .sec-top .arr{transform:rotate(180deg)}
.sec-body{max-height:0;overflow:hidden;transition:max-height 0.25s ease}
.sb-sec.open .sec-body{max-height:600px}
.sec-body-inner{padding:6px 14px 10px}
.sp-row{display:flex;justify-content:space-between;align-items:center;padding:4px 14px}
.sp-lbl{font-size:10px;color:var(--muted)}
.sp-tog{width:28px;height:14px;border-radius:7px;background:rgba(255,255,255,0.1);cursor:pointer;position:relative;transition:background 0.2s}
.sp-tog::after{content:'';position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,0.3);transition:all 0.2s}
.sp-tog.on{background:var(--success)}.sp-tog.on::after{left:16px;background:#fff}
.sp-rng-row{padding:4px 14px}
.sp-rng-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px}
.sp-rng-val{font-size:9px;color:var(--muted);font-variant-numeric:tabular-nums}
.sp-rng{width:100%;height:3px;-webkit-appearance:none;appearance:none;background:rgba(255,255,255,0.08);border-radius:2px;outline:none}
.sp-rng::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:10px;border-radius:50%;background:var(--success);cursor:pointer}
.sp-foot{padding:12px 14px;font-size:9px;color:var(--muted-2);margin-top:auto}
.sp-clr-row{display:flex;align-items:center;gap:8px;padding:3px 14px}
.sp-clr-row input[type=color]{width:20px;height:20px;border:none;border-radius:4px;cursor:pointer;background:transparent;padding:0}
.sp-clr-row .sp-clr-lbl{font-size:10px;color:var(--muted);flex:1}
.sp-clr-row .sp-clr-dot{width:8px;height:8px;border-radius:50%}
#map-container{position:absolute;top:52px;left:240px;right:0;bottom:0;overflow:hidden;cursor:grab;background:var(--bg)}
#map-container:active{cursor:grabbing}
#map-wrapper{position:absolute;transform-origin:0 0}
#map-img{display:block;width:2048px;height:2048px;image-rendering:auto;border-radius:4px}
#map-img.grid-map{content:none;background:repeating-linear-gradient(0deg,transparent,transparent 63px,rgba(255,255,255,0.06) 63px,rgba(255,255,255,0.06) 64px),repeating-linear-gradient(90deg,transparent,transparent 63px,rgba(255,255,255,0.06) 63px,rgba(255,255,255,0.06) 64px);background-color:#0d0d12}
#fov-svg{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:2}
#player-overlay{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:3}
.pm{position:absolute;border-radius:50%;transform:translate(-50%,-50%);z-index:4;pointer-events:none}
.pm::after{content:'';position:absolute;border-radius:50%;pointer-events:none}
.pl{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:4px;white-space:nowrap;font-size:9px;line-height:1.3;text-align:center;pointer-events:none;font-family:'Geist',sans-serif;text-shadow:0 1px 3px rgba(0,0,0,0.9)}
#coords{position:fixed;bottom:8px;left:248px;font-size:10px;color:var(--muted-2);font-family:'Unbounded',monospace;pointer-events:none;z-index:50}
#zoom-badge{position:fixed;bottom:8px;right:8px;font-size:10px;color:var(--muted-2);font-family:'Unbounded',monospace;pointer-events:none;z-index:50}
#info-panel{position:fixed;top:60px;right:12px;z-index:99;display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none}
#lobby-msg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-family:'Unbounded',sans-serif;font-size:22px;font-weight:700;color:#fff;letter-spacing:2px;pointer-events:none;z-index:200;padding:28px 48px;border-radius:14px;background:rgba(18,18,24,0.92);border:1px solid rgba(255,255,255,0.08);box-shadow:0 8px 32px rgba(0,0,0,0.5),0 0 0 1px rgba(255,255,255,0.04);backdrop-filter:blur(16px);text-align:center}
.info-row{display:flex;gap:6px;font-size:11px;font-family:'Unbounded',sans-serif;font-weight:400}
.info-k{color:var(--muted-2)}
.info-v{color:var(--text);font-variant-numeric:tabular-nums}
#pick-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);z-index:9999;display:flex;align-items:center;justify-content:center}
#pick-overlay.hidden{display:none}
#pick-box{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:28px 32px;min-width:300px;max-width:420px;text-align:center}
#pick-box h2{font-size:16px;font-weight:700;color:#fff;margin-bottom:4px}
.pick-sub{font-size:11px;color:var(--muted);margin-bottom:16px}
#pick-list{display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto}
.pick-btn{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:8px;border:1px solid var(--border);background:rgba(255,255,255,0.03);cursor:pointer;transition:all 0.15s}
.pick-btn:hover{background:rgba(255,255,255,0.07);border-color:rgba(255,255,255,0.12)}
.pick-btn .pick-dot{width:10px;height:10px;border-radius:50%}
.pick-btn .pick-name{font-size:12px;color:var(--text);font-family:'Unbounded',sans-serif;font-weight:500}
.pick-btn .pick-tag{font-size:9px;color:var(--muted-2);text-transform:uppercase;letter-spacing:0.08em}
</style>
</head>
<body>
<div id="nav">
<span class="nav-brand">PHANTOM RADAR</span>
<div class="nav-pill" id="pc">0 Players</div>
<div class="nav-pill pos" id="pos">--</div>
<div class="nav-pill status off" id="ss">Waiting...</div>
</div>
<div id="sidebar">
<div class="sb-sec open"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Display</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Dark Map</div><div class="sp-tog" id="t-dark" onclick="tdm()"></div></div>
<div class="sp-row"><div class="sp-lbl">Show FOV</div><div class="sp-tog" id="t-fov" onclick="tfov()"></div></div>
<div class="sp-row"><div class="sp-lbl">Fill FOV</div><div class="sp-tog" id="t-fill" onclick="tfill()"></div></div>
<div class="sp-row"><div class="sp-lbl">Render Range</div><div class="sp-tog" id="t-rng" onclick="trng()"></div></div>
<div class="sp-row"><div class="sp-lbl">Follow Me</div><div class="sp-tog" id="t-fme" onclick="tfme()"></div></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">FOV Scale</div><div class="sp-rng-val" id="fsc-val">100%</div></div><input type="range" class="sp-rng" id="r-fsc" min="10" max="100" step="1" value="100" oninput="cfsc()"></div>
</div></div></div>
<div class="sb-sec open"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Player Labels</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Name</div><div class="sp-tog on" id="t-name" onclick="topt('name',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Distance</div><div class="sp-tog" id="t-dist" onclick="topt('dist',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Weapon</div><div class="sp-tog" id="t-wpn" onclick="topt('wpn',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Kills</div><div class="sp-tog" id="t-kills" onclick="topt('kills',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Platform</div><div class="sp-tog" id="t-plat" onclick="topt('plat',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Level</div><div class="sp-tog" id="t-lvl" onclick="topt('lvl',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">No Self</div><div class="sp-tog" id="t-noself" onclick="topt('noself',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">No Bots</div><div class="sp-tog" id="t-nobots" onclick="topt('nobots',this)"></div></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Dots</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Outline</div><div class="sp-tog on" id="t-dotol" onclick="topt('dotol',this);applyClrs()"></div></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">Dot Size</div><div class="sp-rng-val" id="ds-val">10px</div></div><input type="range" class="sp-rng" id="r-ds" min="4" max="20" step="1" value="10" oninput="cds()"></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">Dot Opacity</div><div class="sp-rng-val" id="dt-val">100%</div></div><input type="range" class="sp-rng" id="r-dt" min="20" max="100" step="5" value="100" oninput="cdt()"></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Teammates</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Ignore Team</div><div class="sp-tog on" id="t-noteam" onclick="topt('noteam',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Name</div><div class="sp-tog" id="t-teamname" onclick="topt('teamname',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Show FOV</div><div class="sp-tog" id="t-teamfov" onclick="topt('teamfov',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Fill FOV</div><div class="sp-tog" id="t-teamfill" onclick="topt('teamfill',this)"></div></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">FOV Scale</div><div class="sp-rng-val" id="tfsc-val">100%</div></div><input type="range" class="sp-rng" id="r-tfsc" min="10" max="100" step="1" value="100" oninput="ctfsc()"></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Colors</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-enemy" style="background:#ef4444"></div><div class="sp-clr-lbl">Enemy</div><input type="color" id="c-enemy" value="#ef4444"></div>
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-team" style="background:#44aaff"></div><div class="sp-clr-lbl">Team</div><input type="color" id="c-team" value="#44aaff"></div>
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-local" style="background:#17c964"></div><div class="sp-clr-lbl">Me</div><input type="color" id="c-local" value="#17c964"></div>
<div style="padding:6px 0"><div class="sp-tog" onclick="rstc()" style="width:auto;padding:3px 10px;border-radius:4px;font-size:9px;color:var(--muted);cursor:pointer;text-align:center">Reset</div></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><span>Text</span><span class="arr">&#9662;</span></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Font Outline</div><div class="sp-tog" id="t-outl" onclick="topt('outl',this);applyPs()"></div></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">Font Size</div><div class="sp-rng-val" id="fs-val">9px</div></div><input type="range" class="sp-rng" id="r-fs" min="4" max="15" step="1" value="9" oninput="cfs()"></div>
</div></div></div>
<div class="sp-foot">Phantom Web Radar v1.0</div>
</div>
<div id="map-container">
<div id="map-wrapper">
<img id="map-img" src="" draggable="false" alt="" class="grid-map">
<svg id="fov-svg" viewBox="0 0 2048 2048" xmlns="http://www.w3.org/2000/svg"><g id="range-g"></g><g id="fov-g"></g></svg>
<div id="player-overlay"></div>
</div></div>
<div id="lobby-msg" style="display:none">You're in the Lobby!</div>
<div id="info-panel"><div class="info-row"><span class="info-k">UWorld:</span><span class="info-v" id="inf-uw">--</span></div><div class="info-row"><span class="info-k">Range Distance:</span><span class="info-v" id="inf-rd">--</span></div><div class="info-row"><span class="info-k">PlayerCount:</span><span class="info-v" id="inf-pc">--</span></div></div>
<div id="coords">0, 0</div>
<div id="zoom-badge">100%</div>
<div id="pick-overlay"><div id="pick-box"><h2>Select Your Player</h2><div class="pick-sub">Choose which player is you on the radar</div><div id="pick-list"></div></div></div>
<script>
var MS=2048,WN=-150000,WX=150000,WR=300000;var isBR=false,mapImg;var mapOX=-8700,mapOY=-700;
var ctr=document.getElementById('map-container'),wrp=document.getElementById('map-wrapper'),
ovl=document.getElementById('player-overlay'),crd=document.getElementById('coords'),
zb=document.getElementById('zoom-badge'),sd=document.getElementById('sd'),st=document.getElementById('st'),
pcEl=document.getElementById('pc'),posEl=document.getElementById('pos');
mapImg=document.getElementById('map-img');
var DEF={enemy:'#ef4444',team:'#44aaff',local:'#17c964'};
var clrs={enemy:DEF.enemy,team:DEF.team,local:DEF.local};
var cStyle=document.createElement('style');document.head.appendChild(cStyle);
var plStyle=document.createElement('style');document.head.appendChild(plStyle);
function h2r(h){var r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return r+','+g+','+b}
function applyClrs(){var e=clrs.enemy,t=clrs.team,l=clrs.local;var sz=opts.ds||10;var lsz=Math.round(sz*1.3);var op=(opts.dt||100)/100;var ol=opts.dotol?'border:1px solid rgba(255,255,255,0.35);':'';var af=opts.dotol?'.pm::after{inset:-3px;border:1px solid rgba(255,255,255,0.12)}':'.pm::after{border:none}';cStyle.textContent='.pm.enemy{width:'+sz+'px;height:'+sz+'px;background:'+e+';box-shadow:0 0 10px rgba('+h2r(e)+',0.5),0 0 3px rgba('+h2r(e)+',0.8);opacity:'+op+';'+ol+'}.pm.team{width:'+sz+'px;height:'+sz+'px;background:'+t+';box-shadow:0 0 10px rgba('+h2r(t)+',0.5),0 0 3px rgba('+h2r(t)+',0.8);opacity:'+op+';'+ol+'}.pm.local{width:'+lsz+'px;height:'+lsz+'px;background:'+l+';box-shadow:0 0 14px rgba('+h2r(l)+',0.5),0 0 4px rgba('+h2r(l)+',0.8);opacity:'+op+';'+ol+'}'+af;document.getElementById('d-enemy').style.background=e;document.getElementById('d-team').style.background=t;document.getElementById('d-local').style.background=l}
function loadClrs(){try{var s=localStorage.getItem('wr_colors');if(s){var o=JSON.parse(s);if(o.enemy)clrs.enemy=o.enemy;if(o.team)clrs.team=o.team;if(o.local)clrs.local=o.local}}catch(e){}}
function saveClrs(){try{localStorage.setItem('wr_colors',JSON.stringify(clrs))}catch(e){}}
function initPickers(){var ce=document.getElementById('c-enemy'),ct=document.getElementById('c-team'),cl=document.getElementById('c-local');ce.value=clrs.enemy;ct.value=clrs.team;cl.value=clrs.local;ce.addEventListener('input',function(){clrs.enemy=ce.value;applyClrs();saveClrs()});ct.addEventListener('input',function(){clrs.team=ct.value;applyClrs();saveClrs()});cl.addEventListener('input',function(){clrs.local=cl.value;applyClrs();saveClrs()})}
function rstc(){clrs.enemy=DEF.enemy;clrs.team=DEF.team;clrs.local=DEF.local;document.getElementById('c-enemy').value=DEF.enemy;document.getElementById('c-team').value=DEF.team;document.getElementById('c-local').value=DEF.local;applyClrs();saveClrs()}
var opts={name:true,dist:false,wpn:false,kills:false,plat:false,lvl:false,outl:true,fs:9,noself:false,nobots:false,noteam:true,teamname:false,teamfov:false,teamfill:false,fsc:100,tfsc:100,dotol:true,ds:10,dt:100};
function saveOpts(){try{localStorage.setItem('wr_opts',JSON.stringify(opts))}catch(e){}}
function loadOpts(){try{var s=localStorage.getItem('wr_opts');if(s){var o=JSON.parse(s);for(var k in o)if(opts.hasOwnProperty(k))opts[k]=o[k]}}catch(e){}}
function applyPs(){var tgs=['name','dist','wpn','kills','plat','lvl','noself','nobots','noteam','teamname','teamfov','teamfill','dotol'];for(var i=0;i<tgs.length;i++){var el=document.getElementById('t-'+tgs[i]);if(el)el.className='sp-tog'+(opts[tgs[i]]?' on':'')}var ol=opts.outl?'-webkit-text-stroke:0.4px rgba(0,0,0,0.85);paint-order:stroke fill':'';plStyle.textContent='.pl{font-size:'+opts.fs+'px;margin-top:'+(opts.ds/2+1)+'px;'+ol+'}'}
function topt(k,el){opts[k]=!opts[k];el.className='sp-tog'+(opts[k]?' on':'');saveOpts()}
var showFov=false,fillFov=false,darkMap=false,showRange=false,followMe=false;
function tdm(){darkMap=!darkMap;document.getElementById('t-dark').className='sp-tog'+(darkMap?' on':'');mapImg.style.filter=darkMap?'grayscale(1) brightness(0.45)':'';try{localStorage.setItem('wr_dark',darkMap?'true':'false')}catch(e){}}
function tfov(){showFov=!showFov;document.getElementById('t-fov').className='sp-tog'+(showFov?' on':'');try{localStorage.setItem('wr_fov',showFov?'true':'false')}catch(e){}}
function tfill(){fillFov=!fillFov;document.getElementById('t-fill').className='sp-tog'+(fillFov?' on':'');try{localStorage.setItem('wr_fill',fillFov?'true':'false')}catch(e){}}
function trng(){showRange=!showRange;document.getElementById('t-rng').className='sp-tog'+(showRange?' on':'');try{localStorage.setItem('wr_rng',showRange?'true':'false')}catch(e){}}
function tfme(){followMe=!followMe;document.getElementById('t-fme').className='sp-tog'+(followMe?' on':'');try{localStorage.setItem('wr_fme',followMe?'true':'false')}catch(e){}}
function loadFov(){try{if(localStorage.getItem('wr_fov')==='true'){showFov=true;document.getElementById('t-fov').className='sp-tog on'}if(localStorage.getItem('wr_fill')==='true'){fillFov=true;document.getElementById('t-fill').className='sp-tog on'}if(localStorage.getItem('wr_rng')==='true'){showRange=true;document.getElementById('t-rng').className='sp-tog on'}if(localStorage.getItem('wr_fme')==='true'){followMe=true;document.getElementById('t-fme').className='sp-tog on'}if(localStorage.getItem('wr_dark')==='true'){darkMap=true;document.getElementById('t-dark').className='sp-tog on';mapImg.style.filter='grayscale(1) brightness(0.45)'}}catch(e){}}
function cfs(){var v=parseInt(document.getElementById('r-fs').value);opts.fs=v;document.getElementById('fs-val').textContent=v+'px';saveOpts();applyPs()}
function cfsc(){var v=parseInt(document.getElementById('r-fsc').value);opts.fsc=v;document.getElementById('fsc-val').textContent=v+'%';saveOpts()}
function ctfsc(){var v=parseInt(document.getElementById('r-tfsc').value);opts.tfsc=v;document.getElementById('tfsc-val').textContent=v+'%';saveOpts()}
function cdt(){var v=parseInt(document.getElementById('r-dt').value);opts.dt=v;document.getElementById('dt-val').textContent=v+'%';saveOpts();applyClrs()}
function cds(){var v=parseInt(document.getElementById('r-ds').value);opts.ds=v;document.getElementById('ds-val').textContent=v+'px';saveOpts();applyClrs()}
loadOpts();loadFov();loadClrs();initPickers();applyClrs();applyPs();
var sc=0.35,px=0,py=0;
function upd(){wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}
upd();
var drag=false,lx=0,ly=0;
ctr.addEventListener('mousedown',function(e){drag=true;lx=e.clientX;ly=e.clientY});
window.addEventListener('mousemove',function(e){if(!drag)return;px+=e.clientX-lx;py+=e.clientY-ly;lx=e.clientX;ly=e.clientY;upd()});
window.addEventListener('mouseup',function(){drag=false});
ctr.addEventListener('wheel',function(e){e.preventDefault();var r=ctr.getBoundingClientRect();var mx=e.clientX-r.left,my=e.clientY-r.top;var os=sc;var d=e.deltaY>0?0.9:1.1;sc=Math.min(Math.max(sc*d,0.05),8);px=mx-(mx-px)*(sc/os);py=my-(my-py)*(sc/os);upd();zb.textContent=Math.round(sc*100)+'%'},{passive:false});
ctr.addEventListener('mousemove',function(e){var r=ctr.getBoundingClientRect();var mx=(e.clientX-r.left-px)/sc,my=(e.clientY-r.top-py)/sc;crd.textContent=Math.round(mx)+', '+Math.round(my)});
var fovG=document.getElementById('fov-g'),rngG=document.getElementById('range-g');
var FLEN=360;
function w2m(x,y){return{x:(x+mapOX-WN)/WR*MS,y:(y+mapOY-WN)/WR*MS}}
function drawFovAt(cx,cy,yaw,fov,col,fill,scale){if(fov<=0)return;var fl=FLEN*(scale||100)/100;var hr=fov/2*Math.PI/180;var a=yaw*Math.PI/180;var lx=cx+Math.cos(a-hr)*fl,ly=cy+Math.sin(a-hr)*fl;var rx=cx+Math.cos(a+hr)*fl,ry=cy+Math.sin(a+hr)*fl;var la=fov>180?1:0;var sx=cx+Math.cos(a-hr)*fl,sy=cy+Math.sin(a-hr)*fl;var ex=cx+Math.cos(a+hr)*fl,ey=cy+Math.sin(a+hr)*fl;var d='M'+cx+','+cy+' L'+sx+','+sy+' A'+fl+','+fl+' 0 '+la+',1 '+ex+','+ey+' Z';if(fill){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill',col);p.setAttribute('fill-opacity','0.1');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.4');p.setAttribute('stroke-width','1');fovG.appendChild(p)}else{var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.5');p.setAttribute('stroke-width','1');fovG.appendChild(p)}}
function drawFov(cx,cy,yaw,fov){if(!showFov||fov<=0)return;drawFovAt(cx,cy,yaw,fov,clrs.local,fillFov,opts.fsc)}
function drawRange(cx,cy){rngG.innerHTML='';if(!showRange)return;var rd=27500/WR*MS;var c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',cx);c.setAttribute('cy',cy);c.setAttribute('r',rd);c.setAttribute('fill','none');c.setAttribute('stroke','rgba(255,255,255,0.15)');c.setAttribute('stroke-width','1');c.setAttribute('stroke-dasharray','6,4');rngG.appendChild(c)}
var pm={},pstate={},lastFrame=0;
var selName=null,picked=false,pickBuilt=false;
function ss(on,txt){var el=document.getElementById('ss');if(on){el.className='nav-pill status on';el.textContent='Connected'}else{el.className='nav-pill status off';el.textContent=txt||'Disconnected'}}
function clr(){ovl.innerHTML='';pm={};pstate={};pcEl.textContent='0 Players';posEl.textContent='--';fovG.innerHTML='';rngG.innerHTML=''}
function lerp(a,b,t){return a+(b-a)*t}
function lerpAngle(a,b,t){var d=b-a;while(d>180)d-=360;while(d<-180)d+=360;return a+d*t}
function smoothFactor(speed,dt){return 1-Math.exp(-speed*dt)}
function mkLbl(p){var L=[];var isT=p.type==='team';if(isT){if(opts.teamname&&p.name)L.push(p.name)}else{var ns='';if(opts.name&&p.name)ns=p.name;if(opts.plat&&p.plat)ns+=(ns?' ':'')+'('+p.plat+')';if(ns)L.push(ns);var st=[];if(opts.kills)st.push('K:'+p.kills);if(opts.lvl&&p.lvl>0)st.push('L:'+p.lvl);if(st.length)L.push(st.join(' | '));if(opts.wpn&&p.wpn&&p.wpn!=='Build Tool')L.push(p.wpn);if(opts.dist&&p.type!=='local')L.push(p.dist+'m')}return L.join('<br>')}
function showPick(ps){if(pickBuilt)return;var team=[],seen={};for(var i=0;i<ps.length;i++){var p=ps[i];if(p.type==='local'||p.type==='team'){var n=p.name||'Unknown';if(!seen[n]){seen[n]=1;team.push(p)}}}if(team.length===0)return;pickBuilt=true;var list=document.getElementById('pick-list');list.innerHTML='';for(var i=0;i<team.length;i++){var p=team[i];var b=document.createElement('div');b.className='pick-btn';var dot=document.createElement('div');dot.className='pick-dot';dot.style.background=p.type==='local'?clrs.local:clrs.team;var nm=document.createElement('span');nm.className='pick-name';nm.textContent=p.name||'Unknown';var tg=document.createElement('span');tg.className='pick-tag';tg.textContent=p.type==='local'?'HOST':'TEAM';b.appendChild(dot);b.appendChild(nm);b.appendChild(tg);b.setAttribute('data-name',p.name||'');b.onclick=function(){selName=this.getAttribute('data-name');picked=true;document.getElementById('pick-overlay').classList.add('hidden')};list.appendChild(b)}}
function up(ps){if(selName){for(var i=0;i<ps.length;i++){if(ps[i].name===selName){ps[i].type='local'}else if(ps[i].type==='local'){ps[i].type='team'}}}var sn={};var c=0;for(var i=0;i<ps.length;i++){var p=ps[i];var k=p.name||p.id;if(sn[k]){continue}var ib=p.bot||(p.name&&p.name.toLowerCase().indexOf('bot')!==-1);if(opts.nobots&&ib){continue}if(opts.noteam&&p.type==='team'){continue}var isSelf=opts.noself&&p.type==='local';if(!isSelf)c++;sn[k]=1;var s=pstate[k];if(!s){var mp=w2m(p.x,p.y);pstate[k]={tx:mp.x,ty:mp.y,cx:mp.x,cy:mp.y,tyaw:p.yaw||0,cyaw:p.yaw||0,fov:p.fov||0,type:p.type||'enemy',wx:p.x,wy:p.y,p:p}}else{var mp=w2m(p.x,p.y);s.tx=mp.x;s.ty=mp.y;s.tyaw=p.yaw||0;s.fov=p.fov||0;s.type=p.type||'enemy';s.wx=p.x;s.wy=p.y;s.p=p}var cls=p.type||'enemy';var m=pm[k];if(!m){m=document.createElement('div');m.className='pm '+cls;var l=document.createElement('div');l.className='pl';m.appendChild(l);ovl.appendChild(m);pm[k]=m}m.className='pm '+cls;var lbl=m.querySelector('.pl');if(lbl)lbl.innerHTML=isSelf?'':mkLbl(p)}for(var k in pm){if(!sn[k]){if(pm[k].parentNode)pm[k].parentNode.removeChild(pm[k]);delete pm[k];delete pstate[k]}}pcEl.textContent=c+' Player'+(c!==1?'s':'')}
function render(now){var dt=(now-lastFrame)/1000;lastFrame=now;if(dt>0.1)dt=0.1;var SP=smoothFactor(6,dt);var SR=smoothFactor(14,dt);var lx=null,ly=null,lyaw=0,lfov=0,lwx=0,lwy=0;var tms=[];var allk=[];for(var k in pstate){var s=pstate[k];s.cx=lerp(s.cx,s.tx,SP);s.cy=lerp(s.cy,s.ty,SP);s.cyaw=lerpAngle(s.cyaw,s.tyaw,SR);var m=pm[k];if(m){m.style.left=s.cx+'px';m.style.top=s.cy+'px';m.style.display=(opts.noself&&s.type==='local')?'none':''}if(s.type==='local'){lx=s.cx;ly=s.cy;lyaw=s.cyaw;lfov=s.fov;lwx=s.wx;lwy=s.wy}if(s.type==='team'){tms.push(s);allk.push(k)}}if(lx!==null){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];var dx=t.cx-lx,dy=t.cy-ly;if(dx*dx+dy*dy<25){var mk=pm[allk[ti]];if(mk)mk.style.display='none'}}}posEl.textContent=lx!==null?Math.round(lwx)+', '+Math.round(lwy):'--';var lm=document.getElementById('lobby-msg');var inLob=lx!==null&&((lwx>=1017&&lwx<=2025&&lwy>=1031&&lwy<=2042)||(Math.abs(lwx-36)<=200&&Math.abs(lwy-126327)<=1000)||(Math.abs(lwx-14273)<=200&&Math.abs(lwy-(-49842))<=1000)||(Math.abs(lwx-7821)<=200&&Math.abs(lwy-(-57834))<=1000)||(Math.abs(lwx-258)<=200&&Math.abs(lwy-(-57908))<=1000));if(inLob){lm.style.display='';wrp.style.display='none'}else{lm.style.display='none';wrp.style.display=''}fovG.innerHTML='';if(opts.teamfov){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];drawFovAt(t.cx,t.cy,t.cyaw,t.fov||80,clrs.team,opts.teamfill,opts.tfsc)}}if(lx!==null){drawFov(lx,ly,lyaw,lfov);drawRange(lx,ly);if(followMe){var vr=ctr.getBoundingClientRect();var rd=27500/WR*MS*2.2;var ns=Math.min(vr.width,vr.height)/rd;sc=Math.min(Math.max(ns,0.15),8);px=vr.width/2-lx*sc;py=vr.height/2-ly*sc;upd()}}else{rngG.innerHTML=''}requestAnimationFrame(render)}
requestAnimationFrame(render);
window.addEventListener('message',function(ev){
  var d=ev.data;
  if(!d||d.type!=='radar_frame')return;
  var f=d.data;
  ss(true);
  if(f.uw)document.getElementById('inf-uw').textContent=f.uw;
  if(f.pc!==undefined){document.getElementById('inf-pc').textContent=f.pc;if(!isBR&&f.pc>=62){isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map')}}
  if(f.rd!==undefined)document.getElementById('inf-rd').textContent=f.rd+'m';
  if(f.players){if(!picked){showPick(f.players);return}up(f.players)}
});
</script>
</body>
</html>`;
}
