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

    const INACTIVE_MSG = "This session is no longer active. The host closed the radar or went offline.";

    // validate hash exists in database
    const { data: row, error } = await sb
      .from("radar_sessions")
      .select("data")
      .eq("hash", h)
      .maybeSingle();

    if (error) {
      setStatus("error");
      setErrorMsg("DB error: " + error.message);
      return;
    }
    if (!row) {
      setStatus("error");
      setErrorMsg(INACTIVE_MSG);
      return;
    }

    // liveness probe: a live host advances data.ts every frame.
    // a frozen ts (crash/restart) or a deleted row means the session is dead.
    const ts0 = (row.data && row.data.ts) ? row.data.ts : 0;
    await new Promise((r) => setTimeout(r, 2200));
    const { data: row2 } = await sb
      .from("radar_sessions")
      .select("data")
      .eq("hash", h)
      .maybeSingle();
    const ts1 = (row2 && row2.data && row2.data.ts) ? row2.data.ts : 0;
    if (!row2 || ts1 === 0 || ts1 === ts0) {
      setStatus("error");
      setErrorMsg(INACTIVE_MSG);
      return;
    }

    // connected — poll with session-end detection
    let pollActive = true;
    let lastTs = ts1, lastChange = Date.now();
    const STALE_MS = 7000;
    function endSession(msg) {
      if (!pollActive) return;
      pollActive = false;
      clearInterval(pollInterval);
      try { ch.unsubscribe(); } catch (e) {}
      channelRef.current = null;
      setStatus("error");
      setErrorMsg(msg);
    }
    const pollInterval = setInterval(async () => {
      if (!pollActive) return;
      try {
        const { data: r } = await sb
          .from("radar_sessions")
          .select("data")
          .eq("hash", h)
          .maybeSingle();
        if (!r) { endSession("This session has ended — the host closed it."); return; }
        if (r.data) {
          const ts = r.data.ts || 0;
          if (ts !== lastTs) { lastTs = ts; lastChange = Date.now(); }
          else if (Date.now() - lastChange > STALE_MS) { endSession("This session has ended — the host went offline."); return; }
          const frame = iframeRef.current;
          if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage({ type: "radar_frame", data: r.data }, "*");
          }
        }
      } catch (e) {}
    }, 100);

    // realtime subscription as bonus (lower latency if it works)
    const ch = sb.channel("radar-watch-" + h).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "radar_sessions", filter: "hash=eq." + h },
      (payload) => {
        const frame = iframeRef.current;
        if (frame && frame.contentWindow && payload.new && payload.new.data) {
          frame.contentWindow.postMessage({ type: "radar_frame", data: payload.new.data }, "*");
        }
      }
    ).subscribe();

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
        position: "fixed", inset: 0, background: "#1A1A1A",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'Inter', sans-serif",
      }}>
        <form onSubmit={handleSubmit} style={{
          background: "rgba(18,18,24,0.92)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 4, padding: "40px 48px", textAlign: "center",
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
              borderRadius: 4, padding: "12px 20px", color: "#fff", fontSize: 18,
              fontFamily: "'JetBrains Mono', monospace", textAlign: "center", letterSpacing: 4,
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
            border: "none", borderRadius: 4, padding: "10px 32px",
            color: status === "connecting" ? "#999" : "#000",
            fontSize: 13, fontWeight: 700, fontFamily: "'Inter', sans-serif",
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
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:#1A1A1A;--surface:rgba(23,24,29,0.92);--surface-2:#1e1f25;--border:rgba(255,255,255,0.05);--text:#e2e2e2;--muted:#9195a0;--muted-2:#50545c;--primary:#9783d1;--primary-rgb:151,131,209;--scheme-end:#8db4e2;--scheme-end-rgb:141,180,226;--accent-grad:linear-gradient(90deg,#9783d1,#8db4e2);--success:#17c964;--danger:#ef4444;--font:'Inter',sans-serif;--font-admin:'Plus Jakarta Sans',system-ui,sans-serif}
html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--text);font-family:var(--font);user-select:none}
#nav{position:fixed;top:0;left:0;right:0;height:58px;background:rgba(18,18,18,0.95);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;padding:0 20px;z-index:100;gap:12px;font-family:var(--font-admin);font-weight:300}
.nav-brand{display:flex;align-items:center;gap:8px;flex-shrink:0;text-decoration:none;font-size:15px;font-weight:700;letter-spacing:-0.01em;color:#fff;font-family:var(--font-admin)}
.nav-brand img{height:38px;width:auto}
.nav-pill{font-size:13px;padding:6px 10px;border-radius:6px;border:0;background:transparent;color:#bdbdbd;font-family:var(--font-admin);white-space:nowrap;transition:background 0.15s ease,color 0.15s ease}
#pc{margin-left:auto}
.nav-pill.status.on{color:var(--success)}
.nav-pill.status.off{color:var(--danger)}
.nav-pill.pos{color:var(--success);font-variant-numeric:tabular-nums}
#sidebar{position:fixed;top:58px;left:0;bottom:0;width:240px;background:#121212;border-right:1px solid rgba(255,255,255,0.08);overflow-y:auto;overflow-x:hidden;z-index:90;display:flex;flex-direction:column;gap:1px;padding:8px 0;font-family:var(--font-admin);scrollbar-width:thin;scrollbar-color:rgba(var(--primary-rgb),0.45) transparent}
#sidebar::-webkit-scrollbar{width:7px}
#sidebar::-webkit-scrollbar-track{background:transparent;margin:4px 0}
#sidebar::-webkit-scrollbar-thumb{background:linear-gradient(180deg,var(--primary),var(--scheme-end));border-radius:4px;border:2px solid transparent;background-clip:padding-box;transition:background .2s ease}
#sidebar::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#a996e0,#9fc3eb);background-clip:padding-box}
.sb-sec{margin-bottom:0}
.sec-top{display:flex;align-items:center;gap:10px;margin:0 8px;padding:6px 10px;border-radius:6px;border-left:2px solid transparent;cursor:pointer;font-size:13px;font-weight:500;color:#bdbdbd;transition:background 0.15s ease,color 0.15s ease}
.sec-top:hover{color:#fff;background:rgba(255,255,255,0.04)}
.sb-sec.open .sec-top{color:#fff;background:rgba(145,157,218,0.16);border-left-color:#919dda}
.sec-top .sec-ico{flex-shrink:0;color:#7c7c7c;transition:color 0.15s ease}
.sb-sec.open .sec-top .sec-ico{color:#919dda}
.sec-top>span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sec-top .arr{margin-left:auto;flex-shrink:0;color:#7c7c7c;transition:transform 0.22s ease,color 0.15s ease}
.sb-sec.open .sec-top .arr{transform:rotate(180deg);color:#919dda}
.sec-body{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows 0.24s ease,opacity 0.18s ease}
.sb-sec.open .sec-body{grid-template-rows:1fr;opacity:1}
.sec-body-inner{overflow:hidden;min-height:0;display:flex;flex-direction:column;gap:2px;margin:4px 8px 6px 24px;padding-left:12px;border-left:1px solid rgba(255,255,255,0.1)}
.sp-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 10px;border-radius:6px;font-size:12.5px;font-weight:500;color:#bdbdbd;transition:background 0.15s ease}
.sp-row:hover{background:rgba(255,255,255,0.04)}
.sp-lbl{font-size:12.5px;font-weight:500;color:#bdbdbd}
.sp-tog{width:19px;height:19px;border-radius:4px;background:var(--surface-2);border:1px solid rgba(255,255,255,0.07);cursor:pointer;position:relative;flex-shrink:0;transition:background 0.2s ease,border-color 0.2s ease,box-shadow 0.2s ease}
.sp-tog:hover{border-color:rgba(var(--primary-rgb),0.45)}
.sp-tog::after{content:'';position:absolute;left:50%;top:50%;width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:translate(-50%,-60%) rotate(45deg) scale(0);opacity:0;transition:transform .22s cubic-bezier(.34,1.56,.64,1),opacity .15s ease}
.sp-tog.on{background:var(--accent-grad);border-color:transparent;box-shadow:0 0 12px rgba(var(--primary-rgb),0.5),inset 0 1px 1px rgba(255,255,255,0.25)}.sp-tog.on::after{transform:translate(-50%,-60%) rotate(45deg) scale(1);opacity:1}
.sp-rng-row{padding:6px 10px}
.sp-rng-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:5px}
.sp-rng-val{font-size:11px;color:var(--primary);font-weight:600;font-variant-numeric:tabular-nums}
.sp-rng{width:100%;height:6px;-webkit-appearance:none;appearance:none;background-color:var(--surface-2);background-image:linear-gradient(90deg,var(--primary),var(--scheme-end));background-repeat:no-repeat;background-size:0% 100%;border-radius:4px;outline:none;cursor:pointer;transition:background-size .12s ease-out,box-shadow .2s ease}
.sp-rng:hover{box-shadow:0 0 0 3px rgba(var(--primary-rgb),0.08)}
.sp-rng::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:#fff;cursor:pointer;box-shadow:0 0 0 3px rgba(var(--primary-rgb),0.25),0 2px 6px rgba(0,0,0,0.5);transition:box-shadow .15s ease,transform .15s ease}
.sp-rng:hover::-webkit-slider-thumb{box-shadow:0 0 0 5px rgba(var(--primary-rgb),0.3),0 2px 8px rgba(0,0,0,0.55);transform:scale(1.08)}
.sp-rng::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:#fff;cursor:pointer;border:none;box-shadow:0 0 0 3px rgba(var(--primary-rgb),0.25)}
.sp-foot{padding:12px 14px;font-size:9px;color:var(--muted-2);margin-top:auto}
.sp-clr-row{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:6px;transition:background 0.15s ease}
.sp-clr-row:hover{background:rgba(255,255,255,0.04)}
.sp-clr-row .sp-clr-lbl{font-size:13px;font-weight:500;color:#bdbdbd;flex:1}
.sp-clr-row .sp-clr-dot{width:8px;height:8px;border-radius:50%}
.sp-swatch{width:19px;height:19px;border:1px solid rgba(255,255,255,0.12);border-radius:4px;cursor:pointer;transition:transform 0.15s ease,box-shadow 0.2s ease;flex-shrink:0;box-shadow:0 0 0 1px rgba(0,0,0,0.3),inset 0 0 6px rgba(0,0,0,0.3)}
.sp-swatch:hover{transform:scale(1.1);box-shadow:0 0 0 2px rgba(255,255,255,0.15),0 0 12px rgba(var(--primary-rgb),0.4)}
#cpk{position:fixed;z-index:9999;display:none;width:220px;background:var(--surface-2);border:1px solid rgba(255,255,255,0.05);border-radius:8px;padding:12px;box-shadow:0 8px 32px rgba(0,0,0,0.6);font-family:var(--font)}
#cpk-sv{position:relative;width:100%;height:140px;border-radius:6px;cursor:crosshair;overflow:hidden}
#cpk-sv-cur{position:absolute;width:12px;height:12px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 4px rgba(0,0,0,0.5);pointer-events:none;transform:translate(-50%,-50%)}
#cpk-hue{width:100%;height:14px;border-radius:7px;margin-top:10px;cursor:crosshair;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);position:relative}
#cpk-hue-cur{position:absolute;width:6px;height:18px;border:2px solid #fff;border-radius:3px;box-shadow:0 0 4px rgba(0,0,0,0.5);pointer-events:none;transform:translate(-50%,-50%);top:50%}
#cpk-hex{display:flex;align-items:center;gap:8px;margin-top:10px}
#cpk-hex label{color:var(--muted-2);font-size:10px}
#cpk-hex input{flex:1;background:var(--bg);border:1px solid rgba(255,255,255,0.05);border-radius:4px;color:var(--text);font-family:var(--font);font-size:11px;padding:4px 8px;outline:none;text-transform:uppercase}
#cpk-hex input:focus{border-color:rgba(var(--primary-rgb),0.5)}
#cpk-preview{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,0.1)}
#map-container{position:absolute;top:58px;left:240px;right:0;bottom:0;overflow:hidden;cursor:grab;background:var(--bg)}
#lobby-bg{position:absolute;inset:0;background:var(--bg);z-index:150;display:none}
#map-container:active{cursor:grabbing}
#map-wrapper{position:absolute;transform-origin:0 0;z-index:2}
#map-img{display:block;width:2048px;height:2048px;image-rendering:auto;border-radius:4px}
#map-img.grid-map{content:none;background-color:var(--bg)}
#grid-overlay{position:absolute;z-index:10;pointer-events:none;overflow:hidden;background-image:linear-gradient(to right,rgba(255,255,255,0.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,0.06) 1px,transparent 1px);background-repeat:repeat;background-position:0 0}
#fov-svg{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:2}
#player-overlay{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:3}
.pm{position:absolute;border-radius:50%;transform:translate(-50%,-50%);z-index:4;pointer-events:none}
.pm::after{content:'';position:absolute;border-radius:50%;pointer-events:none}
.pl{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:4px;white-space:nowrap;font-size:9px;line-height:1.3;text-align:center;pointer-events:none;font-family:var(--font);text-shadow:0 1px 3px rgba(0,0,0,0.9)}
#coords{position:fixed;bottom:8px;left:248px;font-size:11.5px;color:var(--muted-2);font-family:'JetBrains Mono',monospace;pointer-events:none;z-index:50}
#zoom-badge{position:fixed;bottom:8px;right:8px;font-size:11.5px;color:var(--muted-2);font-family:'JetBrains Mono',monospace;pointer-events:none;z-index:50}
#map-dock{position:fixed;left:254px;top:72px;z-index:50;display:flex;flex-direction:column;gap:2px;padding:4px;border-radius:13px;background:rgba(16,17,21,0.66);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(255,255,255,0.08);box-shadow:0 10px 30px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.06)}
#map-dock .dock-div{height:1px;margin:2px 7px;background:rgba(255,255,255,0.07)}
.map-icon-btn{position:relative;width:38px;height:38px;border-radius:9px;background:transparent;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--muted);transition:background .18s ease,color .18s ease}
.map-icon-btn::before{content:'';position:absolute;left:1px;top:50%;width:3px;height:0;border-radius:3px;background:var(--accent-grad);transform:translateY(-50%);transition:height .24s cubic-bezier(.34,1.4,.5,1)}
.map-icon-btn:hover{background:rgba(255,255,255,0.06);color:var(--text)}
.map-icon-btn.on{background:rgba(var(--primary-rgb),0.15);color:var(--primary)}
.map-icon-btn.on::before{height:18px}
.map-icon-btn svg{position:relative;z-index:1;transition:transform .4s cubic-bezier(.34,1.3,.5,1)}
#compass-svg{transition:transform .1s linear}
.dock-lbl{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%) translateX(-5px);white-space:nowrap;padding:5px 9px;border-radius:7px;background:rgba(16,17,21,0.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.09);font-family:var(--font-admin);font-size:11.5px;font-weight:500;letter-spacing:.01em;color:var(--text);opacity:0;pointer-events:none;transition:opacity .15s ease,transform .2s cubic-bezier(.34,1.4,.5,1);box-shadow:0 6px 18px rgba(0,0,0,0.45)}
.dock-lbl::before{content:'';position:absolute;right:100%;top:50%;transform:translateY(-50%);border:5px solid transparent;border-right-color:rgba(16,17,21,0.94)}
.map-icon-btn:hover .dock-lbl{opacity:1;transform:translateY(-50%) translateX(0)}
#info-panel{position:fixed;top:60px;right:12px;z-index:99;display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none}
#lobby-msg{position:absolute;top:50%;left:50%;z-index:200;display:flex;flex-direction:column;width:460px;max-width:calc(100% - 48px);border-radius:4px;overflow:hidden;background:rgba(18,18,18,0.95);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.08);box-shadow:0 24px 70px rgba(0,0,0,0.55),inset 0 1px 0 rgba(255,255,255,0.05);pointer-events:none;font-family:var(--font-admin);transform:translate(-50%,-50%);animation:lobIn .4s cubic-bezier(.34,1.3,.5,1)}
@keyframes lobIn{from{opacity:0;transform:translate(-50%,-46%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.lob-accent{height:2px;width:100%;background:var(--accent-grad);flex-shrink:0}
.lob-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 0}
.lob-pill{display:inline-flex;align-items:center;gap:7px;padding:4px 10px;border-radius:999px;background:rgba(var(--primary-rgb),0.14);border:1px solid rgba(var(--primary-rgb),0.3);font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--primary)}
.lob-pill i{width:6px;height:6px;border-radius:50%;background:var(--primary);animation:lobPulse 1.5s ease-in-out infinite}
@keyframes lobPulse{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(var(--primary-rgb),0.5)}50%{opacity:.4;box-shadow:0 0 0 5px rgba(var(--primary-rgb),0)}}
.lob-code{font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted-2);letter-spacing:0.08em}
.lob-body{display:flex;align-items:flex-start;gap:16px;padding:14px 20px 16px}
.lob-badge{position:relative;width:56px;height:56px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--primary);background:rgba(var(--primary-rgb),0.14);border:1px solid rgba(var(--primary-rgb),0.3);box-shadow:inset 0 1px 0 rgba(255,255,255,0.08);flex-shrink:0}
.lob-badge svg{width:28px;height:28px}
.lob-txt{display:flex;flex-direction:column;gap:5px;text-align:left}
.lob-title{font-size:19px;font-weight:700;letter-spacing:-0.01em;color:#fff}
.lob-title b{background:var(--accent-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;font-weight:700}
.lob-desc{font-size:12.5px;font-weight:400;line-height:1.5;color:var(--muted)}
.lob-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 20px;border-top:1px solid rgba(255,255,255,0.06);background:rgba(255,255,255,0.015)}
.lob-stats{display:flex;gap:22px}
.lob-stat{display:flex;flex-direction:column;gap:2px}
.lob-stat .k{font-size:9px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--muted-2)}
.lob-stat .v{font-size:12.5px;font-weight:600;color:var(--text)}
.lob-wait{display:flex;gap:5px}
.lob-wait span{width:6px;height:6px;border-radius:50%;background:var(--primary);opacity:.3;animation:lobDot 1.2s ease-in-out infinite}
.lob-wait span:nth-child(2){animation-delay:.18s}
.lob-wait span:nth-child(3){animation-delay:.36s}
@keyframes lobDot{0%,60%,100%{opacity:.25;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.lob-load{display:none;flex-direction:column;align-items:center;gap:16px;padding:34px 20px 32px}
#lobby-msg.exiting .lob-head,#lobby-msg.exiting .lob-body,#lobby-msg.exiting .lob-foot{display:none}
#lobby-msg.exiting .lob-load{display:flex;animation:lobLoadIn .3s ease}
#lobby-msg.exiting{animation:lobOut .55s cubic-bezier(.4,0,.6,1) forwards 1.9s}
.lob-ico{position:relative;width:48px;height:48px;display:flex;align-items:center;justify-content:center}
.lob-spin{position:absolute;width:40px;height:40px;border-radius:50%;border:3px solid rgba(var(--primary-rgb),0.18);border-top-color:var(--primary);animation:lobSpin .7s linear infinite,lobFade .3s ease forwards 1.25s}
.lob-check{position:absolute;width:48px;height:48px;opacity:0;transform:scale(.5);animation:lobCheckIn .45s cubic-bezier(.34,1.56,.64,1) forwards 1.3s}
.lob-check .lc-c{fill:none;stroke:var(--success);stroke-width:3;stroke-dasharray:151;stroke-dashoffset:151;animation:lobDraw .5s ease forwards 1.35s}
.lob-check .lc-k{fill:none;stroke:var(--success);stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:lobDraw .35s ease forwards 1.72s}
.lob-load-txt{position:relative;height:19px;width:100%}
.lob-load-txt span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap;font-size:13.5px;font-weight:600;letter-spacing:.01em;color:#fff}
.lob-load-txt .t-load{animation:lobFade .3s ease forwards 1.2s}
.lob-load-txt .t-done{opacity:0;animation:lobFadeIn .35s ease forwards 1.35s}
.lob-bar{width:220px;max-width:72%;height:4px;border-radius:3px;background:rgba(255,255,255,0.08);overflow:hidden}
.lob-bar i{display:block;height:100%;width:0;border-radius:3px;background:var(--accent-grad);animation:lobBar 1.2s cubic-bezier(.4,0,.2,1) forwards,lobBarDone .01s linear forwards 1.25s}
@keyframes lobSpin{to{transform:rotate(360deg)}}
@keyframes lobBar{from{width:0}to{width:100%}}
@keyframes lobBarDone{to{background:var(--success)}}
@keyframes lobDraw{to{stroke-dashoffset:0}}
@keyframes lobCheckIn{to{opacity:1;transform:scale(1)}}
@keyframes lobFade{to{opacity:0}}
@keyframes lobFadeIn{to{opacity:1}}
@keyframes lobLoadIn{from{opacity:0}to{opacity:1}}
@keyframes lobOut{to{opacity:0;transform:translate(-50%,-50%) scale(.95)}}
@keyframes radarIn{from{opacity:0}to{opacity:1}}
.info-row{display:flex;gap:6px;font-size:12.5px;font-family:var(--font);font-weight:400}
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
.pick-btn .pick-name{font-size:12px;color:var(--text);font-family:var(--font);font-weight:500}
.pick-btn .pick-tag{font-size:9px;color:var(--muted-2);text-transform:uppercase;letter-spacing:0.08em}
</style>
</head>
<body>
<div id="nav">
<a href="/" class="nav-brand"><img src="/images/phantom.png" alt="phantom-cheats.com"><span>phantom-cheats.com</span></a>
<div class="nav-pill" id="pc">0 Players</div>
<div class="nav-pill pos" id="pos">--</div>
<div class="nav-pill status off" id="ss">Waiting...</div>
</div>
<div id="sidebar">
<div class="sb-sec open"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg><span>Display</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Dark Map</div><div class="sp-tog" id="t-dark" onclick="tdm()"></div></div>
<div class="sp-row"><div class="sp-lbl">Show FOV</div><div class="sp-tog" id="t-fov" onclick="tfov()"></div></div>
<div class="sp-row"><div class="sp-lbl">Fill FOV</div><div class="sp-tog" id="t-fill" onclick="tfill()"></div></div>
<div class="sp-row"><div class="sp-lbl">Render Range</div><div class="sp-tog" id="t-rng" onclick="trng()"></div></div>
<div class="sp-row"><div class="sp-lbl">Range Ring Color</div><div class="sp-swatch" id="c-range" onclick="openCpk('range',this)"></div></div>
</div></div></div>
<div class="sb-sec open"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span>Player Labels</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Name</div><div class="sp-tog on" id="t-name" onclick="topt('name',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Distance</div><div class="sp-tog" id="t-dist" onclick="topt('dist',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Weapon</div><div class="sp-tog" id="t-wpn" onclick="topt('wpn',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Kills</div><div class="sp-tog" id="t-kills" onclick="topt('kills',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Platform</div><div class="sp-tog" id="t-plat" onclick="topt('plat',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Level</div><div class="sp-tog" id="t-lvl" onclick="topt('lvl',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">No Bots</div><div class="sp-tog" id="t-nobots" onclick="topt('nobots',this)"></div></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>Dots</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">No Self</div><div class="sp-tog" id="t-noself" onclick="topt('noself',this)"></div></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">Dot Size</div><div class="sp-rng-val" id="ds-val">10px</div></div><input type="range" class="sp-rng" id="r-ds" min="4" max="20" step="1" value="10" oninput="cds()"></div>
<div class="sp-rng-row"><div class="sp-rng-hdr"><div class="sp-lbl">Dot Opacity</div><div class="sp-rng-val" id="dt-val">100%</div></div><input type="range" class="sp-rng" id="r-dt" min="20" max="100" step="5" value="100" oninput="cdt()"></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span>Teammates</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Ignore Team</div><div class="sp-tog on" id="t-noteam" onclick="topt('noteam',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Name</div><div class="sp-tog" id="t-teamname" onclick="topt('teamname',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Show FOV</div><div class="sp-tog" id="t-teamfov" onclick="topt('teamfov',this)"></div></div>
<div class="sp-row"><div class="sp-lbl">Fill FOV</div><div class="sp-tog" id="t-teamfill" onclick="topt('teamfill',this)"></div></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".8" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".8" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".8" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".8" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C22 6.012 17.502 2 12 2z"/></svg><span>Colors</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-enemy" style="background:#ef4444"></div><div class="sp-clr-lbl">Enemy</div><div class="sp-swatch" id="c-enemy" onclick="openCpk('enemy',this)" style="background:#ef4444"></div></div>
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-team" style="background:#44aaff"></div><div class="sp-clr-lbl">Team</div><div class="sp-swatch" id="c-team" onclick="openCpk('team',this)" style="background:#44aaff"></div></div>
<div class="sp-clr-row"><div class="sp-clr-dot" id="d-local" style="background:#17c964"></div><div class="sp-clr-lbl">Me</div><div class="sp-swatch" id="c-local" onclick="openCpk('local',this)" style="background:#17c964"></div></div>
<div style="padding:6px 0"><div class="sp-tog" onclick="rstc()" style="width:auto;padding:3px 10px;border-radius:4px;font-size:9px;color:var(--muted);cursor:pointer;text-align:center">Reset</div></div>
</div></div></div>
<div class="sb-sec"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg><span>Text</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
<div class="sp-row"><div class="sp-lbl">Font Outline</div><div class="sp-tog" id="t-outl" onclick="topt('outl',this);applyPs()"></div></div>
</div></div></div>
<div class="sp-foot">Phantom Web Radar v1.0</div>
</div>
<div id="map-container">
<div id="map-wrapper">
<img id="map-img" src="" draggable="false" alt="" class="grid-map">
<svg id="fov-svg" viewBox="0 0 2048 2048" xmlns="http://www.w3.org/2000/svg"><g id="range-g"></g><g id="fov-g"></g></svg>
<div id="player-overlay"></div>
</div>
<div id="grid-overlay"></div>
<div id="lobby-bg"></div>
<div id="lobby-msg" style="display:none"><div class="lob-accent"></div><div class="lob-head"><span class="lob-code">STANDBY</span></div><div class="lob-body"><div class="lob-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.544-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></svg></div><div class="lob-txt"><div class="lob-title">Host is in the <b>Lobby</b></div><div class="lob-desc">Waiting for the match to start. The radar resumes automatically once the host drops into the game.</div></div></div><div class="lob-foot"><div class="lob-stats"><div class="lob-stat"><span class="k">Status</span><span class="v">Waiting for match</span></div></div><div class="lob-wait"><span></span><span></span><span></span></div></div><div class="lob-load"><div class="lob-ico"><div class="lob-spin"></div><svg class="lob-check" viewBox="0 0 52 52"><circle class="lc-c" cx="26" cy="26" r="24"/><path class="lc-k" d="M15 27l7 7 15-15"/></svg></div><div class="lob-load-txt"><span class="t-load">Loading radar&hellip;</span><span class="t-done">Match found</span></div><div class="lob-bar"><i></i></div></div></div>
</div>
<div id="info-panel"><div class="info-row"><span class="info-k">UWorld:</span><span class="info-v" id="inf-uw">--</span></div><div class="info-row"><span class="info-k">Array:</span><span class="info-v" id="inf-pa">--</span></div><div class="info-row"><span class="info-k">State:</span><span class="info-v" id="inf-ps">--</span></div><div class="info-row"><span class="info-k">Range Distance:</span><span class="info-v" id="inf-rd">--</span></div><div class="info-row"><span class="info-k">PlayerCount:</span><span class="info-v" id="inf-pc">--</span></div><div class="info-row"><span class="info-k">Framerate:</span><span class="info-v" id="inf-fps">--</span></div><div class="info-row"><span class="info-k">Delay:</span><span class="info-v" id="inf-delay">--</span></div></div>
<div id="coords">0, 0</div>
<div id="zoom-badge">100%</div>
<div id="map-dock">
<div id="compass-btn" class="map-icon-btn" onclick="trot()"><svg id="compass-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="12,2 14.5,10 12,8 9.5,10" fill="#ef4444" stroke="none"/><polygon points="12,22 9.5,14 12,16 14.5,14" fill="currentColor" stroke="none"/></svg><span class="dock-lbl">Rotate Radar</span></div>
<div class="dock-div"></div>
<div id="follow-btn" class="map-icon-btn" onclick="tfme()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="0" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="24"/><line x1="0" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="24" y2="12"/></svg><span class="dock-lbl">Follow Me</span></div>
</div>
<div id="pick-overlay"><div id="pick-box"><h2>Select Your Player</h2><div class="pick-sub">Choose which player is you on the radar</div><div id="pick-list"></div></div></div>
<div id="cpk"><div id="cpk-sv"><div id="cpk-sv-cur"></div></div><div id="cpk-hue"><div id="cpk-hue-cur"></div></div><div id="cpk-hex"><div id="cpk-preview"></div><label>HEX</label><input id="cpk-inp" maxlength="7" spellcheck="false"></div></div>
<script>
var MS=2048,WN=-150000,WX=150000,WR=300000;var isBR=false,mapImg;var mapOX=-8700,mapOY=-700;
var ctr=document.getElementById('map-container'),wrp=document.getElementById('map-wrapper'),
ovl=document.getElementById('player-overlay'),crd=document.getElementById('coords'),
zb=document.getElementById('zoom-badge'),sd=document.getElementById('sd'),st=document.getElementById('st'),
pcEl=document.getElementById('pc'),posEl=document.getElementById('pos');
mapImg=document.getElementById('map-img');
var DEF={enemy:'#ef4444',team:'#44aaff',local:'#17c964',range:'#9783d1'};
var clrs={enemy:DEF.enemy,team:DEF.team,local:DEF.local,range:DEF.range};
var cStyle=document.createElement('style');document.head.appendChild(cStyle);
var plStyle=document.createElement('style');document.head.appendChild(plStyle);
function h2r(h){var r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return r+','+g+','+b}
function applyClrs(){var e=clrs.enemy,t=clrs.team,l=clrs.local;var sz=opts.ds||10;var lsz=sz;var op=(opts.dt||100)/100;var dol=opts.outl?'box-shadow:0 0 0 0.5px #000;':'';cStyle.textContent='.pm.enemy{width:'+sz+'px;height:'+sz+'px;background:'+e+';opacity:'+op+';'+dol+'}.pm.team{width:'+sz+'px;height:'+sz+'px;background:'+t+';opacity:'+op+';'+dol+'}.pm.local{width:'+lsz+'px;height:'+lsz+'px;background:'+l+';opacity:'+op+';'+dol+'}.pm::after{display:none}';document.getElementById('d-enemy').style.background=e;document.getElementById('d-team').style.background=t;document.getElementById('d-local').style.background=l}
function loadClrs(){try{var s=localStorage.getItem('wr_colors');if(s){var o=JSON.parse(s);if(o.enemy)clrs.enemy=o.enemy;if(o.team)clrs.team=o.team;if(o.local)clrs.local=o.local;if(o.range)clrs.range=o.range}}catch(e){}}
function saveClrs(){try{localStorage.setItem('wr_colors',JSON.stringify(clrs))}catch(e){}}
var cpkEl=document.getElementById('cpk'),cpkSv=document.getElementById('cpk-sv'),cpkSvC=document.getElementById('cpk-sv-cur'),cpkHue=document.getElementById('cpk-hue'),cpkHueC=document.getElementById('cpk-hue-cur'),cpkInp=document.getElementById('cpk-inp'),cpkPrev=document.getElementById('cpk-preview');
var cpkKey=null,cpkH=0,cpkS=1,cpkV=1,cpkDragSv=false,cpkDragHue=false;
function hex2hsv(hex){var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,h=0,s=mx===0?0:d/mx,v=mx;if(d!==0){if(mx===r)h=((g-b)/d+6)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60}return[h,s,v]}
function hsv2hex(h,s,v){var c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,r=0,g=0,b=0;if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}r=Math.round((r+m)*255);g=Math.round((g+m)*255);b=Math.round((b+m)*255);return'#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function cpkUpd(){var hex=hsv2hex(cpkH,cpkS,cpkV);cpkSv.style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,'+hsv2hex(cpkH,1,1)+')';cpkSvC.style.left=(cpkS*100)+'%';cpkSvC.style.top=((1-cpkV)*100)+'%';cpkHueC.style.left=(cpkH/360*100)+'%';cpkInp.value=hex;cpkPrev.style.background=hex;if(cpkKey){clrs[cpkKey]=hex;document.getElementById('c-'+cpkKey).style.background=hex;if(cpkKey!=='range')applyClrs();saveClrs()}}
function openCpk(key,el){if(cpkEl.style.display==='block'&&cpkKey===key){cpkEl.style.display='none';cpkKey=null;return}cpkKey=key;var hsv=hex2hsv(clrs[key]);cpkH=hsv[0];cpkS=hsv[1];cpkV=hsv[2];cpkUpd();cpkEl.style.display='block';var r=el.getBoundingClientRect();var x=r.left-230;var y=r.top;if(x<4)x=r.right+8;if(y+220>window.innerHeight)y=window.innerHeight-224;cpkEl.style.left=x+'px';cpkEl.style.top=y+'px'}
cpkSv.addEventListener('mousedown',function(e){cpkDragSv=true;cpkMoveSv(e)});
cpkHue.addEventListener('mousedown',function(e){cpkDragHue=true;cpkMoveHue(e)});
document.addEventListener('mousemove',function(e){if(cpkDragSv)cpkMoveSv(e);if(cpkDragHue)cpkMoveHue(e)});
document.addEventListener('mouseup',function(){cpkDragSv=false;cpkDragHue=false});
function cpkMoveSv(e){var r=cpkSv.getBoundingClientRect();cpkS=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));cpkV=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));cpkUpd()}
function cpkMoveHue(e){var r=cpkHue.getBoundingClientRect();cpkH=Math.max(0,Math.min(360,(e.clientX-r.left)/r.width*360));cpkUpd()}
cpkInp.addEventListener('input',function(){var v=cpkInp.value.trim();if(/^#[0-9a-fA-F]{6}$/.test(v)){var hsv=hex2hsv(v);cpkH=hsv[0];cpkS=hsv[1];cpkV=hsv[2];cpkUpd()}});
document.addEventListener('mousedown',function(e){if(cpkEl.style.display==='block'&&!cpkEl.contains(e.target)&&!e.target.classList.contains('sp-swatch')){cpkEl.style.display='none';cpkKey=null}});
function initPickers(){var keys=['enemy','team','local','range'];for(var i=0;i<keys.length;i++){document.getElementById('c-'+keys[i]).style.background=clrs[keys[i]]}}
function rstc(){clrs.enemy=DEF.enemy;clrs.team=DEF.team;clrs.local=DEF.local;clrs.range=DEF.range;var keys=['enemy','team','local','range'];for(var i=0;i<keys.length;i++){document.getElementById('c-'+keys[i]).style.background=DEF[keys[i]]}applyClrs();saveClrs()}
var opts={name:true,dist:false,wpn:false,kills:false,plat:false,lvl:false,outl:true,fs:9,noself:false,nobots:false,noteam:true,teamname:false,teamfov:false,teamfill:false,fsc:10,tfsc:10,dotol:true,ds:10,dt:100};
function saveOpts(){try{localStorage.setItem('wr_opts',JSON.stringify(opts))}catch(e){}}
function loadOpts(){try{var s=localStorage.getItem('wr_opts');if(s){var o=JSON.parse(s);for(var k in o)if(opts.hasOwnProperty(k))opts[k]=o[k]}}catch(e){}}
function applyPs(){var tgs=['name','dist','wpn','kills','plat','lvl','noself','nobots','noteam','teamname','teamfov','teamfill','dotol'];for(var i=0;i<tgs.length;i++){var el=document.getElementById('t-'+tgs[i]);if(el)el.className='sp-tog'+(opts[tgs[i]]?' on':'')}var ol=opts.outl?'-webkit-text-stroke:1px #000;paint-order:stroke fill;':'';plStyle.textContent='.pl{font-size:'+opts.fs+'px;margin-top:'+(opts.ds/2+1)+'px;'+ol+'}'}
function topt(k,el){opts[k]=!opts[k];el.className='sp-tog'+(opts[k]?' on':'');saveOpts();if(k==='outl'||k==='dotol')applyClrs();applyPs()}
var showFov=false,fillFov=false,darkMap=false,showRange=false,followMe=false,mapRotating=false,mapRot=0;
var fpsFrames=0,fpsLast=0;
var lobState='hidden',lobT=0;
var _actx=null;
function _ensureAudio(){try{if(!_actx)_actx=new (window.AudioContext||window.webkitAudioContext)();if(_actx.state==='suspended')_actx.resume()}catch(e){}}
window.addEventListener('pointerdown',_ensureAudio,true);window.addEventListener('keydown',_ensureAudio,true);
function playNotify(){try{_ensureAudio();if(!_actx)return;var t=_actx.currentTime+0.02;var master=_actx.createGain();master.connect(_actx.destination);master.gain.value=0.9;var notes=[587.33,739.99,987.77];for(var i=0;i<notes.length;i++){var o=_actx.createOscillator(),g=_actx.createGain();o.type='sine';o.frequency.value=notes[i];var st=t+i*0.085;g.gain.setValueAtTime(0.0001,st);g.gain.exponentialRampToValueAtTime(0.22,st+0.015);g.gain.exponentialRampToValueAtTime(0.0001,st+0.45);o.connect(g);g.connect(master);o.start(st);o.stop(st+0.5)}}catch(e){}}
function tdm(){darkMap=!darkMap;document.getElementById('t-dark').className='sp-tog'+(darkMap?' on':'');mapImg.style.filter=darkMap?'grayscale(1) brightness(0.45)':'';try{localStorage.setItem('wr_dark',darkMap?'true':'false')}catch(e){}}
function tfov(){showFov=!showFov;document.getElementById('t-fov').className='sp-tog'+(showFov?' on':'');try{localStorage.setItem('wr_fov',showFov?'true':'false')}catch(e){}}
function tfill(){fillFov=!fillFov;document.getElementById('t-fill').className='sp-tog'+(fillFov?' on':'');try{localStorage.setItem('wr_fill',fillFov?'true':'false')}catch(e){}}
function trng(){showRange=!showRange;document.getElementById('t-rng').className='sp-tog'+(showRange?' on':'');try{localStorage.setItem('wr_rng',showRange?'true':'false')}catch(e){}}
function tfme(){followMe=!followMe;var fb=document.getElementById('follow-btn');if(fb)fb.className='map-icon-btn'+(followMe?' on':'');if(!followMe&&mapRot!==0){mapRot=0;wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}try{localStorage.setItem('wr_fme',followMe?'true':'false')}catch(e){}}
function loadFov(){try{if(localStorage.getItem('wr_fov')==='true'){showFov=true;document.getElementById('t-fov').className='sp-tog on'}if(localStorage.getItem('wr_fill')==='true'){fillFov=true;document.getElementById('t-fill').className='sp-tog on'}if(localStorage.getItem('wr_rng')==='true'){showRange=true;document.getElementById('t-rng').className='sp-tog on'}if(localStorage.getItem('wr_fme')==='true'){followMe=true;document.getElementById('follow-btn').classList.add('on')}if(localStorage.getItem('wr_dark')==='true'){darkMap=true;document.getElementById('t-dark').className='sp-tog on';mapImg.style.filter='grayscale(1) brightness(0.45)'}if(localStorage.getItem('wr_rot')==='true'){mapRotating=true;document.getElementById('compass-btn').classList.add('on')}}catch(e){}}
function trot(){mapRotating=!mapRotating;document.getElementById('compass-btn').className='map-icon-btn'+(mapRotating?' on':'');if(!mapRotating){mapRot=0;var cs=document.getElementById('compass-svg');if(cs)cs.style.transform='';wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}try{localStorage.setItem('wr_rot',mapRotating?'true':'false')}catch(e){}}
function cdt(){var v=parseInt(document.getElementById('r-dt').value);opts.dt=v;document.getElementById('dt-val').textContent=v+'%';saveOpts();applyClrs()}
function cds(){var v=parseInt(document.getElementById('r-ds').value);opts.ds=v;opts.fs=Math.max(3,Math.round(v*0.8));document.getElementById('ds-val').textContent=v+'px';saveOpts();applyClrs();applyPs()}
function rngFill(el){var mn=+el.min,mx=+el.max,v=+el.value;var p=mx>mn?(v-mn)/(mx-mn)*100:0;el.style.backgroundSize=p+'% 100%'}
document.addEventListener('input',function(e){if(e.target.classList&&e.target.classList.contains('sp-rng'))rngFill(e.target)},true);
function initRng(){var rs=document.querySelectorAll('.sp-rng');for(var i=0;i<rs.length;i++)rngFill(rs[i])}
loadOpts();loadFov();loadClrs();initPickers();applyClrs();applyPs();initRng();
var sc=0.35,px=0,py=0;
function upd(){if(mapRotating&&mapRot!==0){var cr=ctr.getBoundingClientRect();var cx=cr.width/2,cy=cr.height/2;wrp.style.transform='translate('+cx+'px,'+cy+'px) rotate('+mapRot+'deg) translate('+(px-cx)+'px,'+(py-cy)+'px) scale('+sc+')'}else{wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}var go=document.getElementById('grid-overlay');if(go){var mw=2048*sc,mh=2048*sc,gc=53.33*sc;go.style.left=px+'px';go.style.top=py+'px';go.style.width=mw+'px';go.style.height=mh+'px';go.style.backgroundSize=gc+'px '+gc+'px'}var csv=document.getElementById('compass-svg');if(csv)csv.style.transform='rotate('+(mapRotating?-mapRot:0)+'deg)'}
upd();
var drag=false,lx=0,ly=0;
ctr.addEventListener('mousedown',function(e){drag=true;lx=e.clientX;ly=e.clientY});
window.addEventListener('mousemove',function(e){if(!drag)return;px+=e.clientX-lx;py+=e.clientY-ly;lx=e.clientX;ly=e.clientY;upd()});
window.addEventListener('mouseup',function(){drag=false});
ctr.addEventListener('wheel',function(e){e.preventDefault();var r=ctr.getBoundingClientRect();var mx=e.clientX-r.left,my=e.clientY-r.top;var os=sc;var d=e.deltaY>0?0.9:1.1;sc=Math.min(Math.max(sc*d,0.05),8);px=mx-(mx-px)*(sc/os);py=my-(my-py)*(sc/os);upd();zb.textContent=Math.round(sc*100)+'%'},{passive:false});
ctr.addEventListener('mousemove',function(e){var r=ctr.getBoundingClientRect();var mx=(e.clientX-r.left-px)/sc,my=(e.clientY-r.top-py)/sc;crd.textContent=Math.round(mx)+', '+Math.round(my)});
var fovG=document.getElementById('fov-g'),rngG=document.getElementById('range-g');
var FLEN=270;
function w2m(x,y){return{x:(x+mapOX-WN)/WR*MS,y:(y+mapOY-WN)/WR*MS}}
function drawFovAt(cx,cy,yaw,fov,col,fill,scale){if(fov<=0)return;var fl=FLEN*(scale||100)/100;var hr=fov/2*Math.PI/180;var a=yaw*Math.PI/180;var lx=cx+Math.cos(a-hr)*fl,ly=cy+Math.sin(a-hr)*fl;var rx=cx+Math.cos(a+hr)*fl,ry=cy+Math.sin(a+hr)*fl;var la=fov>180?1:0;var sx=cx+Math.cos(a-hr)*fl,sy=cy+Math.sin(a-hr)*fl;var ex=cx+Math.cos(a+hr)*fl,ey=cy+Math.sin(a+hr)*fl;var d='M'+cx+','+cy+' L'+sx+','+sy+' A'+fl+','+fl+' 0 '+la+',1 '+ex+','+ey+' Z';if(fill){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill',col);p.setAttribute('fill-opacity','0.1');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.4');p.setAttribute('stroke-width','1');fovG.appendChild(p)}else{var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.5');p.setAttribute('stroke-width','1');fovG.appendChild(p)}}
function drawFov(cx,cy,yaw,fov){if(!showFov||fov<=0)return;drawFovAt(cx,cy,yaw,fov,clrs.local,fillFov,opts.fsc)}
function drawRange(cx,cy){rngG.innerHTML='';if(!showRange)return;var rd=27500/WR*MS;var rc=h2r(clrs.range);var c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',cx);c.setAttribute('cy',cy);c.setAttribute('r',rd);c.setAttribute('fill','rgba('+rc+',0.06)');c.setAttribute('stroke','rgba('+rc+',0.35)');c.setAttribute('stroke-width','1.5');c.setAttribute('stroke-dasharray','6,4');if(mapRotating)c.setAttribute('transform','rotate('+(-mapRot)+' '+cx+' '+cy+')');rngG.appendChild(c)}
var pm={},pstate={},lastFrame=0,lastPC=0,lastPS='',lastPA='',lastCW='',lastLP='',hostKey=null;
var selName=null,picked=false,pickBuilt=false;
function ss(on,txt){var el=document.getElementById('ss');if(on){el.className='nav-pill status on';el.textContent='Connected'}else{el.className='nav-pill status off';el.textContent=txt||'Disconnected'}}
function clr(){ovl.innerHTML='';pm={};pstate={};pcEl.textContent='0 Players';posEl.textContent='--';fovG.innerHTML='';rngG.innerHTML=''}
function lerp(a,b,t){return a+(b-a)*t}
function lerpAngle(a,b,t){var d=b-a;while(d>180)d-=360;while(d<-180)d+=360;return a+d*t}
function smoothFactor(speed,dt){return 1-Math.exp(-speed*dt)}
function mkLbl(p){var L=[];if(p.type==='local')return '';var isT=p.type==='team';if(isT){if(opts.teamname&&p.name)L.push(p.name)}else{var ns='';if(opts.name&&p.name)ns=p.name;if(opts.plat&&p.plat)ns+=(ns?' (':'')+(ns?p.plat+')':p.plat);if(ns)L.push(ns);var st=[];if(opts.kills)st.push('K:'+p.kills);if(opts.lvl&&p.lvl>0)st.push('L:'+p.lvl);if(st.length)L.push(st.join(' | '));if(opts.wpn&&p.wpn&&p.wpn!=='Build Tool')L.push(p.wpn);if(opts.dist)L.push(p.dist+'m')}return L.join('<br>')}
function showPick(ps){if(pickBuilt)return;var team=[],seen={};for(var i=0;i<ps.length;i++){var p=ps[i];if(p.type==='local'||p.type==='team'){var n=p.name||'Unknown';if(!seen[n]){seen[n]=1;team.push(p)}}}if(team.length===0)return;pickBuilt=true;var list=document.getElementById('pick-list');list.innerHTML='';for(var i=0;i<team.length;i++){var p=team[i];var b=document.createElement('div');b.className='pick-btn';var dot=document.createElement('div');dot.className='pick-dot';dot.style.background=p.type==='local'?clrs.local:clrs.team;var nm=document.createElement('span');nm.className='pick-name';nm.textContent=p.name||'Unknown';var tg=document.createElement('span');tg.className='pick-tag';tg.textContent=p.type==='local'?'HOST':'TEAM';b.appendChild(dot);b.appendChild(nm);b.appendChild(tg);b.setAttribute('data-name',p.name||'');b.onclick=function(){selName=this.getAttribute('data-name');picked=true;document.getElementById('pick-overlay').classList.add('hidden')};list.appendChild(b)}}
function up(ps){for(var i=0;i<ps.length;i++){if(ps[i].type==='local'){hostKey=ps[i].name||ps[i].id;break}}if(selName){for(var i=0;i<ps.length;i++){if(ps[i].name===selName){ps[i].type='local'}else if(ps[i].type==='local'){ps[i].type='team'}}}var sn={};var c=0;for(var i=0;i<ps.length;i++){var p=ps[i];var k=p.name||p.id;if(sn[k]){continue}var ib=p.bot||(p.name&&p.name.toLowerCase().indexOf('bot')!==-1);if(opts.nobots&&ib){continue}if(opts.noteam&&p.type==='team'){continue}var isSelf=opts.noself&&p.type==='local';if(!isSelf)c++;sn[k]=1;var s=pstate[k];if(!s){var mp=w2m(p.x,p.y);pstate[k]={tx:mp.x,ty:mp.y,cx:mp.x,cy:mp.y,tyaw:p.yaw||0,cyaw:p.yaw||0,fov:p.fov||0,type:p.type||'enemy',wx:p.x,wy:p.y,p:p}}else{var mp=w2m(p.x,p.y);s.tx=mp.x;s.ty=mp.y;s.tyaw=p.yaw||0;s.fov=p.fov||0;s.type=p.type||'enemy';s.wx=p.x;s.wy=p.y;s.p=p}var cls=p.type||'enemy';var m=pm[k];if(!m){m=document.createElement('div');m.className='pm '+cls;var l=document.createElement('div');l.className='pl';m.appendChild(l);ovl.appendChild(m);pm[k]=m}m.className='pm '+cls;var lbl=m.querySelector('.pl');if(lbl)lbl.innerHTML=isSelf?'':mkLbl(p)}for(var k in pm){if(!sn[k]){if(pm[k].parentNode)pm[k].parentNode.removeChild(pm[k]);delete pm[k];delete pstate[k]}}pcEl.textContent=c+' Player'+(c!==1?'s':'')}
function render(now){var dt=(now-lastFrame)/1000;lastFrame=now;if(dt>0.1)dt=0.1;var SP=smoothFactor(6,dt);var SR=smoothFactor(14,dt);var lx=null,ly=null,lyaw=0,lfov=0,lwx=0,lwy=0,hx=null,hy=null;var tms=[];var allk=[];for(var k in pstate){var s=pstate[k];s.cx=lerp(s.cx,s.tx,SP);s.cy=lerp(s.cy,s.ty,SP);if(hostKey&&k===(''+hostKey)){hx=s.cx;hy=s.cy}s.cyaw=lerpAngle(s.cyaw,s.tyaw,SR);var m=pm[k];if(m){m.style.left=s.cx+'px';m.style.top=s.cy+'px';m.style.display=(opts.noself&&s.type==='local')?'none':'';m.style.transform=mapRotating?'translate(-50%,-50%) rotate('+(-mapRot)+'deg)':''}if(s.type==='local'){lx=s.cx;ly=s.cy;lyaw=s.cyaw;lfov=s.fov;lwx=s.wx;lwy=s.wy}if(s.type==='team'){tms.push(s);allk.push(k)}}if(lx!==null){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];var dx=t.cx-lx,dy=t.cy-ly;if(dx*dx+dy*dy<25){var mk=pm[allk[ti]];if(mk)mk.style.display='none'}}}posEl.textContent=lx!==null?Math.round(lwx)+', '+Math.round(lwy):'--';var lm=document.getElementById('lobby-msg');var inLob=lastCW==='0x0'&&(lastPS==='0x0'||lastLP==='0x0');var lb=document.getElementById('lobby-bg'),go=document.getElementById('grid-overlay');
if(inLob){if(lobState!=='shown'){lobState='shown';if(lobT){clearTimeout(lobT);lobT=0}lm.className='';lm.style.display='';if(lb)lb.style.display='';wrp.style.display='none';wrp.style.animation='';if(go)go.style.display='none'}}
else if(lobState==='shown'){lobState='exiting';lm.className='exiting';try{setTimeout(playNotify,1250)}catch(e){}lobT=setTimeout(function(){lm.style.display='none';lm.className='';if(lb)lb.style.display='none';wrp.style.display='';wrp.style.animation='radarIn .45s ease';if(go)go.style.display=isBR?'none':'';lobState='hidden';lobT=0},2450)}
else if(lobState==='hidden'){if(lm.style.display!=='none')lm.style.display='none';if(lb&&lb.style.display!=='none')lb.style.display='none'}fovG.innerHTML='';if(opts.teamfov){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];drawFovAt(t.cx,t.cy,t.cyaw,t.fov||80,clrs.team,opts.teamfill,opts.tfsc)}}if(lx!==null){if(mapRotating&&followMe){mapRot=-(lyaw+90)}else if(!followMe&&mapRotating){mapRot=0}var cs=document.getElementById('compass-svg');if(cs)cs.style.transform='rotate('+mapRot+'deg)';drawFov(lx,ly,lyaw,lfov);drawRange(hx!==null?hx:lx,hy!==null?hy:ly);if(followMe){var vr=ctr.getBoundingClientRect();var rd=27500/WR*MS*2.2;var ns=Math.min(vr.width,vr.height)/rd;sc=Math.min(Math.max(ns,0.15),8);px=vr.width/2-lx*sc;py=vr.height/2-ly*sc;upd()}}else{rngG.innerHTML=''}requestAnimationFrame(render)}
requestAnimationFrame(render);
window.addEventListener('message',function(ev){
  var d=ev.data;
  if(!d||d.type!=='radar_frame')return;
  var f=d.data;
  ss(true);
  fpsFrames++;var fnow=performance.now();if(fnow-fpsLast>=1000){var fe=document.getElementById('inf-fps');if(fe)fe.textContent=Math.round(fpsFrames*1000/(fnow-fpsLast))+' fps';fpsFrames=0;fpsLast=fnow}
  if(f.uw)document.getElementById('inf-uw').textContent=f.uw;if(f.pa){lastPA=f.pa;document.getElementById('inf-pa').textContent=f.pa}if(f.ps!==undefined){lastPS=f.ps;document.getElementById('inf-ps').textContent=f.ps}if(f.cw!==undefined){lastCW=f.cw}if(f.lp!==undefined){lastLP=f.lp}
  if(f.pc!==undefined){lastPC=f.pc;document.getElementById('inf-pc').textContent=f.pc;if(!isBR&&f.pc>=62){isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map');document.getElementById('grid-overlay').style.display='none'}}
  if(f.rd!==undefined)document.getElementById('inf-rd').textContent=f.rd+'m';
  if(f.ts){var dl=Date.now()-f.ts;if(dl<0)dl=0;if(dl>99999)dl=99999;var de=document.getElementById('inf-delay');if(de)de.textContent=dl+' ms'}
  if(f.players){if(!picked){showPick(f.players);return}up(f.players)}
});
</script>
</body>
</html>`;
}
