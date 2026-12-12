"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const LOGIN_CSS = `
.wrl-wrap{position:fixed;inset:0;background:#0a0a0c;display:flex;align-items:center;justify-content:center;padding:58px 28px 28px 240px;overflow:auto;font-family:'Inter',system-ui,-apple-system,sans-serif}
.wrl-wrap::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 90% 80% at center,rgba(10,10,12,0),rgba(8,8,10,0.35) 88%);pointer-events:none;z-index:1}
.wrl-bg-frame{position:absolute;inset:0;width:100%;height:100%;border:0;filter:blur(2.4px);opacity:1;pointer-events:none;z-index:0;animation:wrlBgFade 1.1s ease both}
@keyframes wrlBgFade{from{opacity:0}to{opacity:1}}
.wrl-theme{position:absolute;top:18px;right:18px;z-index:3;width:38px;height:38px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(19,19,22,0.72);border:1px solid rgba(255,255,255,0.1);color:#c9cad2;cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:background .15s ease,color .15s ease}
.wrl-theme:hover{background:rgba(32,32,38,0.85);color:#fff}
.wrl-theme svg{width:17px;height:17px}
.wrl-wrap.light .wrl-theme{background:rgba(255,255,255,0.82);border-color:rgba(0,0,0,0.1);color:#44474d}
.wrl-wrap.light .wrl-theme:hover{background:#fff;color:#111}
.wrl-card{position:relative;z-index:2;display:grid;grid-template-columns:1.08fr 0.92fr;max-width:928px;width:100%;background:rgba(17,17,20,0.9);border:1px solid rgba(255,255,255,0.1);border-radius:7px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,0.7);-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);animation:wrlIn .55s cubic-bezier(.2,.9,.3,1) both}
@keyframes wrlIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.wrl-left{padding:36px 34px;border-right:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;gap:24px}
.wrl-brand{display:flex;align-items:center;gap:12px}
.wrl-logo{height:40px;width:auto;flex-shrink:0;display:block}
@keyframes wrlSweep{to{transform:rotate(360deg)}}
.wrl-brandtx{display:flex;flex-direction:column;line-height:1.1}
.wrl-brandtx b{color:#fff;font-size:15px;font-weight:700;letter-spacing:.16em}
.wrl-brandtx span{color:#7c83ff;font-size:10px;font-weight:600;letter-spacing:.3em;margin-top:3px}
.wrl-h{color:#f3f4f6;font-size:22px;font-weight:650;line-height:1.32;letter-spacing:-0.015em;margin:0}
.wrl-sub{color:#8a8c94;font-size:12.5px;line-height:1.65;margin:11px 0 0}
.wrl-shield{display:flex;gap:13px;padding:15px 16px;background:rgba(124,131,255,0.06);border:1px solid rgba(124,131,255,0.16);border-radius:6px}
.wrl-shield-ic{flex-shrink:0;width:32px;height:32px;border-radius:7px;background:rgba(124,131,255,0.14);display:flex;align-items:center;justify-content:center}
.wrl-shield-ic svg{width:17px;height:17px;fill:none;stroke:#9ba2ff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.wrl-shield-t{color:#e9eaf2;font-size:13px;font-weight:650;margin-bottom:3px}
.wrl-shield-p{color:#8a8c94;font-size:11.5px;line-height:1.6;margin:0}
.wrl-faq{margin-top:-15px;border:1px solid rgba(255,255,255,0.08);border-radius:6px;overflow:hidden;background:rgba(255,255,255,0.02)}
.wrl-faq-q{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:transparent;border:0;cursor:pointer;color:#e7e8ee;font-size:12.5px;font-weight:600;font-family:inherit;text-align:left;transition:background .15s ease}
.wrl-faq-q:hover{background:rgba(255,255,255,0.03)}
.wrl-faq-chev{width:15px;height:15px;flex-shrink:0;color:#8a8c94;transition:transform .25s ease}
.wrl-faq.open .wrl-faq-chev{transform:rotate(180deg)}
.wrl-faq-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s cubic-bezier(.3,.9,.3,1)}
.wrl-faq.open .wrl-faq-a{grid-template-rows:1fr}
.wrl-faq-a-in{overflow:hidden}
.wrl-faq-a-in p{margin:0;padding:0 14px 13px;color:#8a8c94;font-size:11.5px;line-height:1.6}
.wrl-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:2px}
.wrl-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.07);border-radius:5px;color:#b4b6be;font-size:11px;font-weight:500}
.wrl-chip .d{width:5px;height:5px;border-radius:50%;background:#6b6d75}
.wrl-chip .d.green{background:#1fd87f}
.wrl-right{padding:40px 36px;display:flex;flex-direction:column;justify-content:center;background:rgba(10,10,13,0.45)}
.wrl-tag{color:#7c83ff;font-size:10.5px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;margin-bottom:11px}
.wrl-rt{color:#fff;font-size:20px;font-weight:650;margin:0;letter-spacing:-0.01em}
.wrl-rsub{color:#86888f;font-size:12.5px;line-height:1.55;margin:7px 0 26px}
.wrl-ilabel{color:#9a9ca4;font-size:11px;font-weight:600;letter-spacing:.02em;margin-bottom:8px;display:block}
.wrl-input{width:100%;box-sizing:border-box;background:#17171b;border:1px solid rgba(255,255,255,0.1);border-radius:5px;padding:13px 16px;color:#fff;font-size:17px;font-family:'JetBrains Mono','SF Mono',monospace;letter-spacing:5px;text-align:center;outline:none;transition:border-color .18s ease,box-shadow .18s ease}
.wrl-input::placeholder{color:#44454c;letter-spacing:5px}
.wrl-input:focus{border-color:#7c83ff;box-shadow:0 0 0 3px rgba(124,131,255,0.14)}
.wrl-input.err{border-color:#ef4444;box-shadow:0 0 0 3px rgba(239,68,68,0.12)}
.wrl-input:disabled{opacity:.55}
.wrl-note{font-size:11.5px;line-height:1.5;margin:12px 2px 0;min-height:16px;display:flex;align-items:center;gap:8px}
.wrl-note.muted{color:#6a6c73}
.wrl-note.connecting{color:#7c83ff}
.wrl-note.err{color:#f06565}
.wrl-spin{width:13px;height:13px;border-radius:50%;border:2px solid rgba(124,131,255,0.25);border-top-color:#7c83ff;animation:wrlSpin .7s linear infinite;flex-shrink:0}
@keyframes wrlSpin{to{transform:rotate(360deg)}}
.wrl-btn{margin-top:20px;width:100%;background:#1fd87f;color:#05291a;border:0;border-radius:5px;padding:13px;font-size:13.5px;font-weight:700;font-family:inherit;letter-spacing:.01em;cursor:pointer;transition:background .16s ease,transform .1s ease}
.wrl-btn:hover{background:#2ee98e}
.wrl-btn:active{transform:translateY(1px)}
.wrl-btn:disabled{background:#26272c;color:#6a6c73;cursor:wait}
.wrl-foot{display:flex;align-items:center;justify-content:space-between;margin-top:22px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.06);color:#6a6c73;font-size:11px}
.wrl-live{display:inline-flex;align-items:center;gap:6px;color:#8a8c94}
.wrl-live i{width:6px;height:6px;border-radius:50%;background:#1fd87f;box-shadow:0 0 0 0 rgba(31,216,127,0.5);animation:wrlPulse 2s ease-out infinite}
@keyframes wrlPulse{0%{box-shadow:0 0 0 0 rgba(31,216,127,0.45)}70%{box-shadow:0 0 0 6px rgba(31,216,127,0)}100%{box-shadow:0 0 0 0 rgba(31,216,127,0)}}
@media(max-width:760px){.wrl-wrap{padding:28px}.wrl-card{grid-template-columns:1fr;max-width:460px}.wrl-left{border-right:0;border-bottom:1px solid rgba(255,255,255,0.06)}}
.wrl-wrap.light{background:#e6e8ec}
.wrl-wrap.light::after{background:radial-gradient(ellipse 90% 80% at center,rgba(255,255,255,0),rgba(226,228,232,0.4) 88%)}
.wrl-wrap.light .wrl-card{background:rgba(255,255,255,0.86);border-color:rgba(0,0,0,0.1);box-shadow:0 30px 90px rgba(0,0,0,0.18)}
.wrl-wrap.light .wrl-left{border-right-color:rgba(0,0,0,0.08)}
.wrl-wrap.light .wrl-brandtx b{color:#1c1d21}
.wrl-wrap.light .wrl-h{color:#14151a}
.wrl-wrap.light .wrl-sub{color:#565b63}
.wrl-wrap.light .wrl-shield{background:rgba(124,131,255,0.09);border-color:rgba(124,131,255,0.24)}
.wrl-wrap.light .wrl-shield-ic{background:rgba(124,131,255,0.16)}
.wrl-wrap.light .wrl-shield-ic svg{stroke:#5a62e0}
.wrl-wrap.light .wrl-shield-t{color:#1c1d21}
.wrl-wrap.light .wrl-shield-p{color:#565b63}
.wrl-wrap.light .wrl-faq{border-color:rgba(0,0,0,0.1);background:rgba(0,0,0,0.02)}
.wrl-wrap.light .wrl-faq-q{color:#1c1d21}
.wrl-wrap.light .wrl-faq-q:hover{background:rgba(0,0,0,0.03)}
.wrl-wrap.light .wrl-faq-chev{color:#6b7178}
.wrl-wrap.light .wrl-faq-a-in p{color:#565b63}
.wrl-wrap.light .wrl-chip{background:rgba(0,0,0,0.03);border-color:rgba(0,0,0,0.09);color:#44474d}
.wrl-wrap.light .wrl-right{background:rgba(255,255,255,0.55)}
.wrl-wrap.light .wrl-rt{color:#14151a}
.wrl-wrap.light .wrl-rsub{color:#565b63}
.wrl-wrap.light .wrl-ilabel{color:#44474d}
.wrl-wrap.light .wrl-input{background:#fff;border-color:rgba(0,0,0,0.14);color:#14151a}
.wrl-wrap.light .wrl-input::placeholder{color:#b0b3b9}
.wrl-wrap.light .wrl-note.muted{color:#878a91}
.wrl-wrap.light .wrl-foot{border-top-color:rgba(0,0,0,0.08);color:#878a91}
.wrl-wrap.light .wrl-live{color:#565b63}
`;

export default function WebRadarClient({ initialHash }) {
  const [hash, setHash] = useState(initialHash ? initialHash.toUpperCase() : "");
  const [status, setStatus] = useState("idle"); // idle | connecting | connected | error
  const [errorMsg, setErrorMsg] = useState("");
  const iframeRef = useRef(null);
  const channelRef = useRef(null);
  const gotDataRef = useRef(false);
  const autoConnected = useRef(false);
  const router = useRouter();
  const [lightTheme, setLightTheme] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);

  useEffect(() => {
    try { setLightTheme(localStorage.getItem("wr_theme") === "light"); } catch (e) {}
  }, []);

  useEffect(() => {
    const h = initialHash ? initialHash.toUpperCase() : "";
    if (h && autoConnected.current !== h) {
      autoConnected.current = h;
      setHash(h);
      if (channelRef.current) { try { channelRef.current.stop(); } catch (e) {} channelRef.current = null; }
      connect(h);
    }
  }, [initialHash]);

  useEffect(() => {
    function onMsg(ev) {
      const d = ev.data;
      if (!d || d.type !== "wr_logout") return;
      if (channelRef.current) { try { channelRef.current.stop(); } catch (e) {} channelRef.current = null; }
      setErrorMsg("");
      setStatus("idle");
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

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

    const INACTIVE_MSG = "This session is no longer active!";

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

    // connect optimistically: the row exists, so the session is real.
    // liveness is judged by the freshest frame from EITHER poll or realtime,
    // so a stale read on one channel never kills a session another is feeding.
    let pollActive = true;
    let lastSeenTs = (row.data && row.data.ts) ? row.data.ts : 0;
    let lastDataAt = Date.now();
    let missingReads = 0;
    const STALE_MS = 15000;
    function endSession(msg) {
      if (!pollActive) return;
      pollActive = false;
      clearInterval(pollInterval);
      clearInterval(watchdog);
      try { ch.unsubscribe(); } catch (e) {}
      channelRef.current = null;
      setStatus("error");
      setErrorMsg(msg);
    }
    function pushFrame(data) {
      if (!data) return;
      if (data.ts && data.ts !== lastSeenTs) { lastSeenTs = data.ts; lastDataAt = Date.now(); }
      gotDataRef.current = true;
      const frame = iframeRef.current;
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ type: "radar_frame", data: data }, "*");
      }
    }
    const pollInterval = setInterval(async () => {
      if (!pollActive) return;
      try {
        const { data: r } = await sb
          .from("radar_sessions")
          .select("data")
          .eq("hash", h)
          .maybeSingle();
        if (!r) { missingReads++; } else { missingReads = 0; if (r.data) pushFrame(r.data); }
      } catch (e) {}
    }, 100);
    // watchdog: only ends after a sustained gap in fresh data (from any channel),
    // or after the row is gone for a sustained run of reads (host closed it).
    const watchdog = setInterval(() => {
      if (!pollActive) return;
      if (missingReads >= 40) { endSession(INACTIVE_MSG); return; }
      if (Date.now() - lastDataAt > STALE_MS) { endSession(INACTIVE_MSG); return; }
    }, 1000);

    // realtime subscription — lowest latency, and keeps liveness fresh
    const ch = sb.channel("radar-watch-" + h).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "radar_sessions", filter: "hash=eq." + h },
      (payload) => {
        if (payload.new && payload.new.data) pushFrame(payload.new.data);
      }
    ).subscribe();

    setStatus("connected");
    channelRef.current = { ch, pollInterval, stop: () => { pollActive = false; clearInterval(pollInterval); clearInterval(watchdog); ch.unsubscribe(); } };
  }

  function handleSubmit(e) {
    e.preventDefault();
    const h = hash.trim().toUpperCase();
    if (h.length < 4) { setErrorMsg("Hash too short"); setStatus("error"); return; }
    router.push("/web-radar/" + encodeURIComponent(h));
  }

  const radarHTML = buildRadarHTML();

  if (status !== "connected") {
    return (
      <div className={"wrl-wrap" + (lightTheme ? " light" : "")}>
        <style>{LOGIN_CSS}</style>
        <button
          type="button"
          className="wrl-theme"
          title="Toggle theme"
          onClick={() => setLightTheme((v) => { const nv = !v; try { localStorage.setItem("wr_theme", nv ? "light" : "dark"); } catch (e) {} return nv; })}
        >
          {lightTheme ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><line x1="12" y1="2" x2="12" y2="5" /><line x1="12" y1="19" x2="12" y2="22" /><line x1="2" y1="12" x2="5" y2="12" /><line x1="19" y1="12" x2="22" y2="12" /><line x1="4.9" y1="4.9" x2="7" y2="7" /><line x1="17" y1="17" x2="19.1" y2="19.1" /><line x1="4.9" y1="19.1" x2="7" y2="17" /><line x1="17" y1="7" x2="19.1" y2="4.9" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" /></svg>
          )}
        </button>
        <iframe
          key={lightTheme ? "bg-light" : "bg-dark"}
          name="wr-preview"
          className="wrl-bg-frame"
          srcDoc={radarHTML}
          sandbox="allow-scripts allow-same-origin"
          scrolling="no"
          tabIndex={-1}
          aria-hidden="true"
        />
        <div className="wrl-card">
          <div className="wrl-left">
            <div className="wrl-brand">
              <img className="wrl-logo" src="/images/phantom.png" alt="phantom-cheats.com" />
              <div className="wrl-brandtx">
                <b>PHANTOM</b>
                <span>-CHEATS.COM</span>
              </div>
            </div>

            <div>
              <h1 className="wrl-h">Website Radar</h1>
              <p className="wrl-sub">Live enemy positions, streamed straight to browser.</p>
            </div>

            <div className="wrl-shield">
              <div className="wrl-shield-ic">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" /><path d="M9 12l2 2 4-4" /></svg>
              </div>
              <div>
                <div className="wrl-shield-t">Completely undetectable</div>
                <p className="wrl-shield-p">Runs entirely outside the game — nothing injected, hooked or drawn in the client. Data streams to this page over the network, so there's zero overlay and nothing for anti-cheat to scan.</p>
              </div>
            </div>

            <div className={"wrl-faq" + (faqOpen ? " open" : "")}>
              <button type="button" className="wrl-faq-q" onClick={() => setFaqOpen((v) => !v)}>
                <span>How do I get a hash code?</span>
                <svg className="wrl-faq-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              <div className="wrl-faq-a"><div className="wrl-faq-a-in"><p>The user playing with our cheat must launch a session and provide you with the hash code that will allow you to view the radar.</p></div></div>
            </div>

            <div className="wrl-chips">
              <span className="wrl-chip"><i className="d green" />WebView</span>
              <span className="wrl-chip"><i className="d green" />Low latency</span>
              <span className="wrl-chip"><i className="d green" />Accurate</span>
              <span className="wrl-chip"><i className="d green" />Transparent</span>
            </div>
          </div>

          <form className="wrl-right" onSubmit={handleSubmit}>
            <div className="wrl-tag">Session access</div>
            <h2 className="wrl-rt">Connect to a host</h2>
            <p className="wrl-rsub">Paste the hash shown in the loader to open its radar.</p>

            <label className="wrl-ilabel" htmlFor="wrl-hash">Hash code</label>
            <input
              id="wrl-hash"
              type="text"
              value={hash}
              onChange={(e) => setHash(e.target.value.toUpperCase())}
              placeholder="XXXXXXXX"
              maxLength={12}
              autoFocus
              disabled={status === "connecting"}
              className={"wrl-input" + (status === "error" ? " err" : "")}
            />

            {status === "connecting" ? (
              <div className="wrl-note connecting"><span className="wrl-spin" />Establishing secure session…</div>
            ) : status === "error" && errorMsg ? (
              <div className="wrl-note err">{errorMsg}</div>
            ) : (
              <div className="wrl-note muted">Encrypted end-to-end · never stored</div>
            )}

            <button type="submit" disabled={status === "connecting"} className="wrl-btn">
              {status === "connecting" ? "Connecting…" : "Open radar"}
            </button>

            <div className="wrl-foot">
              <span className="wrl-live"><i />Relay online</span>
              <span>No account required</span>
            </div>
          </form>
        </div>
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
.atb-nav{margin-left:auto;display:flex;align-items:center;gap:2px;flex-shrink:0}
.atb-link{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:6px;font-size:13px;color:#bdbdbd;text-decoration:none;cursor:pointer;background:transparent;border:0;font-family:var(--font-admin);font-variant-numeric:tabular-nums;white-space:nowrap;transition:background .15s ease,color .15s ease}
.atb-link:hover{background:rgba(255,255,255,0.04);color:#fff}
.atb-icon{width:32px;height:32px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:6px;border:0;background:transparent;color:#bdbdbd;cursor:pointer;transition:background .15s ease,color .15s ease}
.atb-icon:hover{background:rgba(255,255,255,0.08);color:#f2f2f2}
@media(max-width:860px){.atb-lbl{display:none}}
#resp-modal{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#resp-modal.open{display:flex}
.resp-card{width:min(92%,560px);background:rgba(20,20,24,0.98);border:1px solid rgba(255,255,255,0.08);border-radius:4px;padding:20px;font-family:var(--font-admin);box-shadow:0 24px 70px rgba(0,0,0,0.6)}
.resp-head{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:16px}
.resp-kick{font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--primary);margin-bottom:3px}
.resp-head h3{font-size:16px;font-weight:700;color:#fff}
.resp-close{width:30px;height:30px;border:0;background:transparent;color:#bdbdbd;cursor:pointer;border-radius:4px;display:flex;align-items:center;justify-content:center;transition:background .15s ease,color .15s ease}
.resp-close:hover{background:rgba(255,255,255,0.08);color:#fff}
.resp-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
.resp-stat{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:4px;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03)}
.resp-stat .k{font-size:11px;font-weight:500;color:#7c7c7c;text-transform:uppercase;letter-spacing:0.04em}
.resp-stat .v{font-size:18px;font-weight:600;color:#fff;font-variant-numeric:tabular-nums}
.resp-chartwrap{width:100%;border-radius:4px;border:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.2);padding:10px;margin-bottom:12px}
.resp-foot{margin:0;color:#7c7c7c;font-size:11px;line-height:1.5}
html.light{--bg:#f2f3f5;--surface:#ffffff;--surface-2:#e9ebee;--surface-3:#dfe2e6;--text:#1c1d21;--muted:#5b616b;--muted-2:#9aa0a8;--border:rgba(0,0,0,0.08)}
html.light body{background:var(--bg);color:var(--text)}
html.light #nav{background:rgba(255,255,255,0.92);border-bottom-color:rgba(0,0,0,0.08)}
html.light .nav-brand,html.light .nav-brand span{color:#1c1d21}
html.light .atb-link{color:#555}
html.light .atb-link:hover{background:rgba(0,0,0,0.05);color:#111}
html.light .atb-icon{color:#555}
html.light .atb-icon:hover{background:rgba(0,0,0,0.06);color:#111}
html.light #sidebar{background:#f2f3f5;border-right-color:rgba(0,0,0,0.08)}
html.light .sec-top{color:#444}
html.light .sec-top:hover{background:rgba(0,0,0,0.05);color:#111}
html.light .sb-sec.open .sec-top{color:#1c1d21;background:rgba(145,157,218,0.2)}
html.light .sp-lbl,html.light .sp-clr-row .sp-clr-lbl{color:#444}
html.light .info-k{color:#9aa0a8}html.light .info-v{color:#1c1d21}
html.light #map-container,html.light #lobby-bg{background:var(--bg)}
html.light #grid-overlay{background-image:linear-gradient(to right,rgba(0,0,0,0.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(0,0,0,0.07) 1px,transparent 1px)}
html.light .sb-user-card{background:rgba(0,0,0,0.03);border-color:rgba(0,0,0,0.1)}
html.light .sb-name{color:#1c1d21}
html.light .resp-card{background:#ffffff;border-color:rgba(0,0,0,0.1)}
html.light .resp-head h3,html.light .resp-stat .v,html.light .sb-sub{color:#1c1d21}
#sidebar{position:fixed;top:58px;left:0;bottom:0;width:240px;background:#121212;border-right:1px solid rgba(255,255,255,0.08);overflow-y:auto;overflow-x:hidden;z-index:90;display:flex;flex-direction:column;gap:1px;padding:8px 0;font-family:var(--font-admin)}
#sidebar::-webkit-scrollbar{width:11px}
#sidebar::-webkit-scrollbar-track{background:transparent;margin:6px 0}
#sidebar::-webkit-scrollbar-thumb{background:var(--surface-2);border-radius:999px;border:3.5px solid transparent;background-clip:padding-box;min-height:44px}
html.light #map-dock{background:rgba(255,255,255,0.74);border-color:rgba(0,0,0,0.1);box-shadow:0 10px 30px rgba(0,0,0,0.14),inset 0 1px 0 rgba(255,255,255,0.7)}
html.light #map-dock .dock-div{background:rgba(0,0,0,0.1)}
html.light .map-icon-btn{color:#4b5159}
html.light .map-icon-btn:hover{background:rgba(0,0,0,0.06);color:#111}
html.light .map-icon-btn.on{background:var(--accent-grad);color:#fff}
html.light .dock-lbl{background:rgba(255,255,255,0.96);color:#1c1d21;border-color:rgba(0,0,0,0.08);box-shadow:0 6px 18px rgba(0,0,0,0.14)}
html.light .dock-lbl::before{border-right-color:rgba(255,255,255,0.96)}
html.light #zoom-badge{color:#6b7178}
html.light .pl{color:#000;text-shadow:0 1px 2px rgba(255,255,255,0.95),0 0 3px rgba(255,255,255,0.85)}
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
.sp-foot{padding:8px 2px 0;font-size:9px;color:var(--muted-2)}
.sb-foot{margin-top:auto;padding:12px;flex:0 0 auto;display:flex;flex-direction:column;gap:6px;border-top:1px solid rgba(255,255,255,0.06);position:sticky;bottom:-8px;background:#121212;z-index:2}
html.light .sb-foot{background:#f2f3f5;border-top-color:rgba(0,0,0,0.08)}
.sb-user-card{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 10px;border-radius:4px;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03);min-width:0}
.sb-ava{width:34px;height:34px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;background:rgba(145,157,218,0.18);color:#a5b8e8}
.sb-meta{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.sb-name{margin:0;color:#f3f4f6;font-size:12px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;filter:blur(4px);user-select:none;transition:filter .35s ease;cursor:default}
.sb-user-card:hover .sb-name{filter:blur(0)}
.sb-sub{margin:0;color:#8b929c;font-size:11px;font-weight:500;line-height:1.25;font-variant-numeric:tabular-nums}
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
#map-container{position:absolute;top:58px;left:240px;right:0;bottom:0;overflow:hidden;cursor:grab;background:var(--bg)}
#lobby-bg{position:absolute;inset:0;background:var(--bg);z-index:150;display:none}
#host-dead{position:absolute;top:16px;left:50%;transform:translateX(-50%) translateY(-12px);z-index:160;display:none;align-items:center;gap:7px;padding:8px 15px;border-radius:5px;background:rgba(220,38,38,0.16);border:1px solid rgba(248,113,113,0.45);color:#ff6b6b;font-family:var(--font-admin);font-size:13px;font-weight:700;letter-spacing:0.02em;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(0,0,0,0.4);pointer-events:none}
#host-dead.on{display:flex;animation:hostDeadIn .3s cubic-bezier(.2,1.1,.3,1) both}
#host-dead svg{color:#ff6b6b}
@keyframes hostDeadIn{from{opacity:0;transform:translateX(-50%) translateY(-12px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
#map-container:active{cursor:grabbing}
#map-wrapper{position:absolute;transform-origin:0 0;z-index:2}
#map-img{display:block;width:2048px;height:2048px;image-rendering:auto;border-radius:4px}
#map-img.grid-map{content:none;background-color:var(--bg)}
#grid-overlay{position:absolute;z-index:10;pointer-events:none;overflow:hidden;background-image:linear-gradient(to right,rgba(255,255,255,0.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,0.06) 1px,transparent 1px);background-repeat:repeat;background-position:0 0}
#fov-svg{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:2}
#player-overlay{position:absolute;top:0;left:0;width:2048px;height:2048px;pointer-events:none;z-index:3}
.pm{position:absolute;border-radius:50%;transform:translate(-50%,-50%);z-index:4;pointer-events:none}
.pm.local{z-index:20}
.pm::after{content:'';position:absolute;border-radius:50%;pointer-events:none}
.pl{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:4px;white-space:nowrap;font-size:9px;line-height:1.3;text-align:center;pointer-events:none;font-family:var(--font);text-shadow:0 1px 3px rgba(0,0,0,0.9)}
#coords{position:fixed;bottom:8px;left:248px;font-size:11.5px;color:var(--muted-2);font-family:'JetBrains Mono',monospace;pointer-events:none;z-index:50}
#zoom-badge{position:fixed;bottom:8px;right:8px;font-size:11.5px;color:var(--muted-2);font-family:'JetBrains Mono',monospace;pointer-events:none;z-index:50}
#map-dock{position:fixed;left:254px;top:72px;z-index:50;display:flex;flex-direction:column;gap:2px;padding:4px;border-radius:13px;background:rgba(16,17,21,0.66);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(255,255,255,0.08);box-shadow:0 10px 30px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.06)}
#map-dock .dock-div{height:1px;margin:2px 7px;background:rgba(255,255,255,0.07)}
.map-icon-btn{position:relative;width:38px;height:38px;border-radius:9px;background:transparent;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--muted);transition:background .18s ease,color .18s ease}
.map-icon-btn::before{content:'';position:absolute;left:1px;top:50%;width:3px;height:0;border-radius:3px;background:var(--accent-grad);transform:translateY(-50%);transition:height .24s cubic-bezier(.34,1.4,.5,1)}
.map-icon-btn:hover{background:rgba(255,255,255,0.06);color:var(--text)}
.map-icon-btn.on{background:var(--accent-grad);color:#fff;box-shadow:0 2px 10px rgba(var(--primary-rgb),0.4)}
.map-icon-btn.on::before{height:0}
.map-icon-btn svg{position:relative;z-index:1;transition:transform .4s cubic-bezier(.34,1.3,.5,1)}
#compass-svg{transition:transform .1s linear}
.dock-lbl{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%) translateX(-5px);white-space:nowrap;padding:5px 9px;border-radius:7px;background:rgba(16,17,21,0.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.09);font-family:var(--font-admin);font-size:11.5px;font-weight:500;letter-spacing:.01em;color:var(--text);opacity:0;pointer-events:none;transition:opacity .15s ease,transform .2s cubic-bezier(.34,1.4,.5,1);box-shadow:0 6px 18px rgba(0,0,0,0.45)}
.dock-lbl::before{content:'';position:absolute;right:100%;top:50%;transform:translateY(-50%);border:5px solid transparent;border-right-color:rgba(16,17,21,0.94)}
.map-icon-btn:hover .dock-lbl{opacity:1;transform:translateY(-50%) translateX(0)}
.ico-wrap{display:inline-flex;align-items:center;justify-content:center;position:relative;z-index:1}
#player-btn.on svg,#follow-btn.on svg,#dark-btn.on svg{animation:dkPop .45s cubic-bezier(.34,1.6,.5,1)}
#compass-btn.on .ico-wrap{animation:dkPop .45s cubic-bezier(.34,1.6,.5,1)}
#player-btn:hover svg{animation:dkBob .55s ease}
#follow-btn:hover svg{animation:dkLaunch .6s ease}
#dark-btn:hover svg{animation:dkWake .6s ease}
#compass-btn:hover .ico-wrap{animation:dkSpin .7s cubic-bezier(.4,0,.2,1)}
@keyframes dkBob{0%{transform:translateY(0)}30%{transform:translateY(-3px)}60%{transform:translateY(1px)}100%{transform:translateY(0)}}
@keyframes dkLaunch{0%{transform:translate(0,0)}35%{transform:translate(3px,-3px)}70%{transform:translate(-1px,1px)}100%{transform:translate(0,0)}}
@keyframes dkWake{0%{transform:rotate(0)}30%{transform:rotate(-22deg)}62%{transform:rotate(12deg)}100%{transform:rotate(0)}}
@keyframes dkSpin{to{transform:rotate(360deg)}}
@keyframes dkPop{0%{transform:scale(1)}40%{transform:scale(1.28)}70%{transform:scale(.94)}100%{transform:scale(1)}}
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
.lob-badge{position:relative;width:56px;height:56px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#fff;background:var(--accent-grad);border:1px solid transparent;box-shadow:inset 0 1px 0 rgba(255,255,255,0.2),0 4px 14px rgba(var(--primary-rgb),0.35);flex-shrink:0}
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
.info-k{color:rgba(255,255,255,0.55)}
.info-v{color:var(--text);font-variant-numeric:tabular-nums}
#pick-overlay{position:fixed;inset:0;background:rgba(8,8,10,0.42);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:58px 28px 28px 240px}
#pick-overlay.hidden{display:none}
#pick-box{background:rgba(17,17,20,0.92);border:1px solid rgba(255,255,255,0.1);border-radius:4px;padding:20px 22px;min-width:286px;max-width:352px;text-align:center;box-shadow:0 30px 90px rgba(0,0,0,0.72);-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3)}
#pick-box h2{font-size:15px;font-weight:700;color:#fff;margin-bottom:3px;letter-spacing:-0.01em}
.pick-sub{font-size:10.5px;color:var(--muted);margin-bottom:14px}
#pick-list{display:flex;flex-direction:column;gap:5px;max-height:260px;overflow-y:auto}
.pick-btn{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:4px;border:1px solid var(--border);background:rgba(255,255,255,0.03);cursor:pointer;transition:all 0.15s}
.pick-btn:hover{background:rgba(255,255,255,0.07);border-color:rgba(var(--primary-rgb),0.4)}
.pick-btn .pick-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.pick-btn .pick-name{font-size:12px;color:var(--text);font-family:var(--font);font-weight:500}
.pick-btn .pick-tag{font-size:9px;color:var(--muted-2);text-transform:uppercase;letter-spacing:0.08em;margin-left:auto}
.pick-manual{margin-top:13px;padding-top:13px;border-top:1px solid rgba(255,255,255,0.07)}
.pick-manual-row{display:flex;gap:6px}
#pick-search{flex:1;min-width:0;padding:9px 11px;border-radius:4px;border:1px solid var(--border);background:rgba(255,255,255,0.03);color:var(--text);font-family:var(--font);font-size:12px;outline:none;transition:border-color .15s}
#pick-search:focus{border-color:rgba(var(--primary-rgb),0.6)}
#pick-search::placeholder{color:var(--muted-2)}
#pick-search-btn{padding:0 15px;border-radius:4px;border:1px solid transparent;background:var(--accent-grad);color:#fff;font-family:var(--font-admin);font-size:10.5px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;cursor:pointer;white-space:nowrap;transition:filter .15s}
#pick-search-btn:hover{filter:brightness(1.12)}
.pick-faq{margin-top:9px;border:1px solid rgba(255,255,255,0.07);border-radius:4px;overflow:hidden;text-align:left}
.pick-faq-q{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:9px 12px;background:rgba(255,255,255,0.02);border:0;color:var(--text);font-family:var(--font);font-size:11.5px;font-weight:600;cursor:pointer}
.pick-faq-q:hover{background:rgba(255,255,255,0.045)}
.pick-faq-q svg{width:13px;height:13px;flex-shrink:0;transition:transform .25s ease;color:var(--muted)}
.pick-faq.open .pick-faq-q svg{transform:rotate(180deg)}
.pick-faq-a-wrap{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}
.pick-faq.open .pick-faq-a-wrap{grid-template-rows:1fr}
.pick-faq-a{overflow:hidden;min-height:0}
.pick-faq-a p{padding:2px 12px 11px;margin:0;font-size:11px;line-height:1.55;color:var(--muted)}
#track-msg{position:absolute;top:16px;left:50%;transform:translateX(-50%) translateY(-12px);z-index:161;display:none;align-items:center;gap:7px;padding:8px 15px;border-radius:5px;background:rgba(234,179,8,0.16);border:1px solid rgba(250,204,21,0.45);color:#fde047;font-family:var(--font-admin);font-size:13px;font-weight:700;letter-spacing:0.02em;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(0,0,0,0.4);pointer-events:none}
#track-msg.on{display:flex;animation:hostDeadIn .3s cubic-bezier(.2,1.1,.3,1) both}
#wr-toast{position:fixed;right:18px;bottom:18px;z-index:10050;display:none;align-items:center;gap:11px;padding:12px 15px 13px;min-width:234px;border-radius:4px;background:rgba(22,22,24,0.92);border:1px solid rgba(255,255,255,0.08);box-shadow:0 10px 34px rgba(0,0,0,0.5);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);overflow:hidden;font-family:var(--font-admin);pointer-events:none}
html.light #wr-toast{background:rgba(252,252,253,0.94);border-color:rgba(0,0,0,0.08);box-shadow:0 10px 34px rgba(0,0,0,0.14)}
#wr-toast.in{display:flex;animation:wrToastIn .42s cubic-bezier(.2,1.1,.3,1) both}
#wr-toast.out{display:flex;animation:wrToastOut .4s cubic-bezier(.4,0,.6,1) both}
@keyframes wrToastIn{0%{opacity:0;transform:translateX(26px) scale(.96)}100%{opacity:1;transform:translateX(0) scale(1)}}
@keyframes wrToastOut{0%{opacity:1;transform:translateX(0) scale(1)}100%{opacity:0;transform:translateX(26px) scale(.96)}}
.wr-toast-ic{flex-shrink:0;width:30px;height:30px;border-radius:7px;background:rgba(34,197,94,0.12);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
.wr-toast-ic::before{content:'';position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(120deg,transparent 38%,rgba(255,255,255,0.22) 50%,transparent 62%);transform:translateX(-120%)}
#wr-toast.in .wr-toast-ic::before{animation:wrSheen .55s .22s ease-out both}
@keyframes wrSheen{to{transform:translateX(120%)}}
.wr-toast-ic svg{width:16px;height:16px;display:block;fill:none;stroke:#22c55e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transform-origin:50% 42%}
#wr-toast.in .wr-toast-ic svg{animation:wrStamp .46s cubic-bezier(.3,1.5,.5,1) both}
@keyframes wrStamp{0%{transform:translateY(-5px) scale(.55);opacity:0}45%{opacity:1}62%{transform:translateY(0) scale(1.14)}100%{transform:translateY(0) scale(1)}}
.wr-toast-tx{display:flex;flex-direction:column;gap:1px;line-height:1.25}
.wr-toast-tx b{font-size:12.5px;color:var(--text);font-weight:600}
.wr-toast-tx span{font-size:10.5px;color:var(--muted-2)}
.wr-toast-bar{position:absolute;left:0;bottom:0;height:2px;width:100%;transform-origin:left;background:linear-gradient(90deg,#22c55e,#4ade80)}
#wr-toast.in .wr-toast-bar{animation:wrBar 2.6s linear forwards}
@keyframes wrBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
</style>
</head>
<body>
<div id="nav">
<a href="/" class="nav-brand"><img src="/images/phantom.png" alt="phantom-cheats.com"><span>phantom-cheats.com</span></a>
<nav class="atb-nav">
<div class="nav-pill status off" id="ss">Waiting...</div>
<a href="https://phantom-cheats.com" target="_blank" rel="noopener noreferrer" class="atb-link"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span class="atb-lbl">Website</span></a>
<a href="https://discord.gg/phantom-cheats" target="_blank" rel="noopener noreferrer" class="atb-link"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.08.12 18.1.143 18.115a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg><span class="atb-lbl">Discord</span></a>
<a href="https://discord.gg/phantom-cheats" target="_blank" rel="noopener noreferrer" class="atb-link"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span class="atb-lbl">Support</span></a>
<button type="button" class="atb-link atb-btn" onclick="openResp()" title="Backend response monitor"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>Response:</span><span id="resp-val">—</span></button>
<button type="button" class="atb-icon atb-btn" id="theme-btn" onclick="toggleTheme()" title="Theme"></button>
<button type="button" class="atb-icon atb-btn" onclick="doLogout()" title="Sign out"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
</nav>
</div>
<div id="resp-modal" onclick="if(event.target===this)closeResp()"><div class="resp-card"><div class="resp-head"><div><div class="resp-kick">Backend monitor</div><h3>Response time</h3></div><button class="resp-close" onclick="closeResp()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div><div class="resp-stats"><div class="resp-stat"><span class="k">Current</span><strong class="v" id="resp-cur">—</strong></div><div class="resp-stat"><span class="k">Average</span><strong class="v" id="resp-avg">—</strong></div><div class="resp-stat"><span class="k">Samples</span><strong class="v" id="resp-smp">0</strong></div></div><div class="resp-chartwrap"><svg id="resp-chart" viewBox="0 0 560 140" preserveAspectRatio="none" style="width:100%;height:auto;display:block"></svg></div><p class="resp-foot">Response time is measured every second against the backend REST endpoint.</p></div></div>
<div id="sidebar">
<div class="sb-sec open"><div class="sec-top" onclick="this.parentNode.classList.toggle('open')"><svg class="sec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg><span>Display</span><svg class="arr" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div><div class="sec-body"><div class="sec-body-inner">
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
<div class="sb-foot"><div class="sb-user-card"><span class="sb-ava"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span><div class="sb-meta"><strong class="sb-name">A7F2K9X3</strong><span class="sb-sub" id="sb-sess">Session: --:--</span></div></div></div>
</div>
<div id="map-container">
<div id="map-wrapper">
<img id="map-img" src="" draggable="false" alt="" class="grid-map">
<svg id="fov-svg" viewBox="0 0 2048 2048" xmlns="http://www.w3.org/2000/svg"><g id="range-g"></g><g id="fov-g"></g></svg>
<div id="player-overlay"></div>
</div>
<div id="grid-overlay"></div>
<div id="lobby-bg"></div>
<div id="host-dead"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9h.01"/><path d="M15 9h.01"/><path d="M8 13a4 4 0 0 1 8 0"/><circle cx="12" cy="12" r="10"/></svg>Host Died!</div>
<div id="track-msg"></div>
<div id="lobby-msg" style="display:none"><div class="lob-accent"></div><div class="lob-head"><span class="lob-code">STANDBY</span></div><div class="lob-body"><div class="lob-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.544-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></svg></div><div class="lob-txt"><div class="lob-title">Host is in the <b>Lobby</b></div><div class="lob-desc">Waiting for the match to start. The radar resumes automatically once the host drops into the game.</div></div></div><div class="lob-foot"><div class="lob-stats"><div class="lob-stat"><span class="k">Status</span><span class="v">Waiting for match</span></div></div><div class="lob-wait"><span></span><span></span><span></span></div></div><div class="lob-load"><div class="lob-ico"><div class="lob-spin"></div><svg class="lob-check" viewBox="0 0 52 52"><circle class="lc-c" cx="26" cy="26" r="24"/><path class="lc-k" d="M15 27l7 7 15-15"/></svg></div><div class="lob-load-txt"><span class="t-load">Loading radar&hellip;</span><span class="t-done">Match found</span></div><div class="lob-bar"><i></i></div></div></div>
</div>
<div id="info-panel"><div class="info-row"><span class="info-k">UWorld:</span><span class="info-v" id="inf-uw">--</span></div><div class="info-row"><span class="info-k">Array:</span><span class="info-v" id="inf-pa">--</span></div><div class="info-row"><span class="info-k">State:</span><span class="info-v" id="inf-ps">--</span></div><div class="info-row"><span class="info-k">Range Distance:</span><span class="info-v" id="inf-rd">--</span></div><div class="info-row"><span class="info-k">Position:</span><span class="info-v" id="inf-pos">--</span></div><div class="info-row"><span class="info-k">PlayerCount:</span><span class="info-v" id="inf-pc">--</span></div><div class="info-row"><span class="info-k">Framerate:</span><span class="info-v" id="inf-fps">--</span></div><div class="info-row"><span class="info-k">Delay:</span><span class="info-v" id="inf-delay">--</span></div></div>
<div id="coords">0, 0</div>
<div id="zoom-badge">100%</div>
<div id="map-dock">
<div id="player-btn" class="map-icon-btn" onclick="reopenPick()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span class="dock-lbl" id="pl-lbl">Player: —</span></div>
<div class="dock-div"></div>
<div id="compass-btn" class="map-icon-btn" onclick="trot()"><span class="ico-wrap"><svg id="compass-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg></span><span class="dock-lbl">Rotate Radar</span></div>
<div class="dock-div"></div>
<div id="follow-btn" class="map-icon-btn" onclick="tfme()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg><span class="dock-lbl">Follow Me</span></div>
<div class="dock-div"></div>
<div id="zin-btn" class="map-icon-btn" onclick="zoomBy(1.25)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span class="dock-lbl">Zoom In</span></div>
<div id="zout-btn" class="map-icon-btn" onclick="zoomBy(0.8)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span class="dock-lbl">Zoom Out</span></div>
<div class="dock-div"></div>
<div id="dark-btn" class="map-icon-btn" onclick="tdm()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span class="dock-lbl">Dark Mode</span></div>
</div>
<div id="pick-overlay" class="hidden"><div id="pick-box"><h2>Select Your Player</h2><div class="pick-sub">Choose which player is you on the radar</div><div id="pick-list"></div><div class="pick-manual"><div class="pick-manual-row"><input id="pick-search" type="text" placeholder="Search by display name" autocomplete="off" spellcheck="false" onkeydown="if(event.key==='Enter')pickManual()"><button id="pick-search-btn" onclick="pickManual()">Track</button></div></div><div class="pick-faq" id="pick-faq"><button class="pick-faq-q" onclick="togglePickFaq()">Why doesn't it show me?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></button><div class="pick-faq-a-wrap"><div class="pick-faq-a"><p>You're not in the match and you're not shown as a teammate, so the radar can't tell which dot is you. Pick yourself once and it locks on — or search a visible player's display name above to track them instead.</p></div></div></div></div></div>
<div id="cpk"><div id="cpk-sv"><div id="cpk-sv-cur"></div></div><div id="cpk-hue"><div id="cpk-hue-cur"></div></div><div id="cpk-hex"><label>HEX</label><input id="cpk-inp" maxlength="7" spellcheck="false"></div></div>
<script>
var MS=2048,WN=-150000,WX=150000,WR=300000;var isBR=false,mapImg;var mapOX=-8700,mapOY=-700;
var ctr=document.getElementById('map-container'),wrp=document.getElementById('map-wrapper'),
ovl=document.getElementById('player-overlay'),crd=document.getElementById('coords'),
zb=document.getElementById('zoom-badge'),sd=document.getElementById('sd'),st=document.getElementById('st'),
pcEl=document.getElementById('inf-pc'),posEl=document.getElementById('inf-pos');
mapImg=document.getElementById('map-img');
var DEF={enemy:'#ef4444',team:'#44aaff',local:'#17c964',range:'#9783d1'};
var clrs={enemy:DEF.enemy,team:DEF.team,local:DEF.local,range:DEF.range};
var cStyle=document.createElement('style');document.head.appendChild(cStyle);
var plStyle=document.createElement('style');document.head.appendChild(plStyle);
function h2r(h){var r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return r+','+g+','+b}
function applyClrs(){var e=clrs.enemy,t=clrs.team,l=clrs.local;var sz=opts.ds||10;var lsz=sz;var op=(opts.dt||100)/100;var dol=opts.outl?'box-shadow:0 0 0 0.5px #000;':'';cStyle.textContent='.pm.enemy{width:'+sz+'px;height:'+sz+'px;background:'+e+';opacity:'+op+';'+dol+'}.pm.team{width:'+sz+'px;height:'+sz+'px;background:'+t+';opacity:'+op+';'+dol+'}.pm.local{width:'+lsz+'px;height:'+lsz+'px;background:'+l+';opacity:'+op+';'+dol+'}.pm::after{display:none}';document.getElementById('d-enemy').style.background=e;document.getElementById('d-team').style.background=t;document.getElementById('d-local').style.background=l}
function loadClrs(){try{var s=localStorage.getItem('wr_colors');if(s){var o=JSON.parse(s);if(o.enemy)clrs.enemy=o.enemy;if(o.team)clrs.team=o.team;if(o.local)clrs.local=o.local;if(o.range)clrs.range=o.range}}catch(e){}}
function saveClrs(){try{localStorage.setItem('wr_colors',JSON.stringify(clrs))}catch(e){}savedToast()}
var cpkEl=document.getElementById('cpk'),cpkSv=document.getElementById('cpk-sv'),cpkSvC=document.getElementById('cpk-sv-cur'),cpkHue=document.getElementById('cpk-hue'),cpkHueC=document.getElementById('cpk-hue-cur'),cpkInp=document.getElementById('cpk-inp');
var cpkKey=null,cpkH=0,cpkS=1,cpkV=1,cpkDragSv=false,cpkDragHue=false;
function hex2hsv(hex){var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,h=0,s=mx===0?0:d/mx,v=mx;if(d!==0){if(mx===r)h=((g-b)/d+6)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60}return[h,s,v]}
function hsv2hex(h,s,v){var c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,r=0,g=0,b=0;if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}r=Math.round((r+m)*255);g=Math.round((g+m)*255);b=Math.round((b+m)*255);return'#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function cpkUpd(){var hex=hsv2hex(cpkH,cpkS,cpkV);cpkSv.style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,'+hsv2hex(cpkH,1,1)+')';cpkSvC.style.left=(cpkS*100)+'%';cpkSvC.style.top=((1-cpkV)*100)+'%';cpkHueC.style.left=(cpkH/360*100)+'%';cpkInp.value=hex;if(cpkKey){clrs[cpkKey]=hex;document.getElementById('c-'+cpkKey).style.background=hex;if(cpkKey!=='range')applyClrs();saveClrs()}}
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
var opts={name:true,dist:false,wpn:false,kills:false,plat:false,lvl:false,outl:true,fs:9,noself:false,nobots:false,noteam:false,teamname:false,teamfov:false,teamfill:false,fsc:10,tfsc:10,dotol:true,ds:10,dt:100};
var toastT=0,toastOutT=0;
function savedToast(){var t=document.getElementById('wr-toast');if(!t){t=document.createElement('div');t.id='wr-toast';t.innerHTML='<div class="wr-toast-ic"><svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg></div><div class="wr-toast-tx"><b>Saved</b><span>Setting saved automatically</span></div><div class="wr-toast-bar"></div>';document.body.appendChild(t)}if(toastT){clearTimeout(toastT);toastT=0}if(toastOutT){clearTimeout(toastOutT);toastOutT=0}t.classList.remove('in','out');void t.offsetWidth;t.classList.add('in');toastT=setTimeout(function(){t.classList.remove('in');t.classList.add('out');toastOutT=setTimeout(function(){t.classList.remove('out')},400)},2600)}
function saveOpts(){try{localStorage.setItem('wr_opts',JSON.stringify(opts))}catch(e){}savedToast()}
function loadOpts(){try{var s=localStorage.getItem('wr_opts');if(s){var o=JSON.parse(s);for(var k in o)if(opts.hasOwnProperty(k))opts[k]=o[k]}}catch(e){}}
function applyPs(){var tgs=['name','dist','wpn','kills','plat','lvl','noself','nobots','noteam','teamname','teamfov','teamfill','dotol'];for(var i=0;i<tgs.length;i++){var el=document.getElementById('t-'+tgs[i]);if(el)el.className='sp-tog'+(opts[tgs[i]]?' on':'')}var light=document.documentElement.classList.contains('light');var ol=opts.outl?'-webkit-text-stroke:'+(light?'0.4px':'1px')+' #000;paint-order:stroke fill;':'';plStyle.textContent='.pl{font-size:'+opts.fs+'px;margin-top:'+(opts.ds/2+1)+'px;'+ol+'}'}
function topt(k,el){opts[k]=!opts[k];el.className='sp-tog'+(opts[k]?' on':'');saveOpts();if(k==='outl'||k==='dotol')applyClrs();applyPs()}
var showFov=false,fillFov=false,darkMap=false,showRange=false,followMe=false,mapRotating=false,mapRot=0;
var fpsFrames=0,fpsLast=0;
var lobState='hidden',lobT=0,lobPX=null,lobPY=null,lobStableAt=0,hostSpecAt=0;
var _actx=null;
function _ensureAudio(){try{if(!_actx)_actx=new (window.AudioContext||window.webkitAudioContext)();if(_actx.state==='suspended')_actx.resume()}catch(e){}}
window.addEventListener('pointerdown',_ensureAudio,true);window.addEventListener('keydown',_ensureAudio,true);
function playNotify(){try{_ensureAudio();if(!_actx)return;var t=_actx.currentTime+0.02;var master=_actx.createGain();master.connect(_actx.destination);master.gain.value=0.9;var notes=[587.33,739.99,987.77];for(var i=0;i<notes.length;i++){var o=_actx.createOscillator(),g=_actx.createGain();o.type='sine';o.frequency.value=notes[i];var st=t+i*0.085;g.gain.setValueAtTime(0.0001,st);g.gain.exponentialRampToValueAtTime(0.22,st+0.015);g.gain.exponentialRampToValueAtTime(0.0001,st+0.45);o.connect(g);g.connect(master);o.start(st);o.stop(st+0.5)}}catch(e){}}
var sessBase=null,sessWall=0;
function _fmtDur(ms){var s=Math.max(0,Math.floor(ms/1000));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),se=s%60;function p(n){return('0'+n).slice(-2)}return p(h)+':'+p(m)+':'+p(se)}
function _tickSess(){var e=document.getElementById('sb-sess');if(!e)return;e.textContent='Session: '+(sessBase==null?'--:--:--':_fmtDur(sessBase+(performance.now()-sessWall)))}
_tickSess();setInterval(_tickSess,1000);
var SUN_SVG='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
var MOON_SVG='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
function applyTheme(light){var h=document.documentElement;if(light)h.classList.add('light');else h.classList.remove('light');var tb=document.getElementById('theme-btn');if(tb)tb.innerHTML=light?MOON_SVG:SUN_SVG}
function toggleTheme(){var light=!document.documentElement.classList.contains('light');applyTheme(light);try{localStorage.setItem('wr_theme',light?'light':'dark')}catch(e){}applyPs();savedToast()}
(function(){var light=false;try{light=localStorage.getItem('wr_theme')==='light'}catch(e){}applyTheme(light)})();
function doLogout(){try{window.parent.postMessage({type:'wr_logout'},'*')}catch(e){}}
var respHist=[],respMs=null,respOpen=false,realOrigin='';
function pingOrigin(){if(realOrigin)return realOrigin;var o=location.origin;if(o&&o!=='null')return o;try{if(document.location.ancestorOrigins&&document.location.ancestorOrigins.length)return document.location.ancestorOrigins[0]}catch(e){}return ''}
function pingResp(){var origin=pingOrigin();if(!origin)return;var target=origin+'/api/ping?t='+Date.now();var start=performance.now();var done=function(){var ms=Math.round(performance.now()-start);respMs=ms;respHist.push(ms);if(respHist.length>60)respHist.shift();var rv=document.getElementById('resp-val');if(rv)rv.textContent=ms+'ms';if(respOpen)renderResp()};fetch(target,{method:'GET',cache:'no-store'}).then(done,done)}
function openResp(){respOpen=true;var m=document.getElementById('resp-modal');if(m)m.classList.add('open');renderResp()}
function closeResp(){respOpen=false;var m=document.getElementById('resp-modal');if(m)m.classList.remove('open')}
function renderResp(){var cur=document.getElementById('resp-cur'),avg=document.getElementById('resp-avg'),smp=document.getElementById('resp-smp'),sv=document.getElementById('resp-chart');if(cur)cur.textContent=respMs==null?'—':respMs+'ms';if(smp)smp.textContent=respHist.length;if(avg)avg.textContent=respHist.length?Math.round(respHist.reduce(function(a,b){return a+b},0)/respHist.length)+'ms':'—';if(!sv)return;if(!respHist.length){sv.innerHTML='';return}var W=560,H=140,n=respHist.length,mx=Math.max.apply(null,respHist),mn=Math.min.apply(null,respHist),rng=Math.max(1,mx-mn),pts=[];for(var i=0;i<n;i++){var x=n===1?0:(i/(n-1))*W;var y=H-6-((respHist[i]-mn)/rng)*(H-12);pts.push(x.toFixed(1)+','+y.toFixed(1))}sv.innerHTML='<polyline fill="none" stroke="#9783d1" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="'+pts.join(' ')+'"/>'}
setInterval(pingResp,1000);pingResp();
function tdm(){darkMap=!darkMap;var db=document.getElementById('dark-btn');if(db)db.className='map-icon-btn'+(darkMap?' on':'');mapImg.style.filter=darkMap?'grayscale(1) brightness(0.45)':'';try{localStorage.setItem('wr_dark',darkMap?'true':'false')}catch(e){}}
function tfov(){showFov=!showFov;document.getElementById('t-fov').className='sp-tog'+(showFov?' on':'');try{localStorage.setItem('wr_fov',showFov?'true':'false')}catch(e){}}
function tfill(){fillFov=!fillFov;document.getElementById('t-fill').className='sp-tog'+(fillFov?' on':'');try{localStorage.setItem('wr_fill',fillFov?'true':'false')}catch(e){}}
function trng(){showRange=!showRange;document.getElementById('t-rng').className='sp-tog'+(showRange?' on':'');try{localStorage.setItem('wr_rng',showRange?'true':'false')}catch(e){}}
function tfme(){followMe=!followMe;var fb=document.getElementById('follow-btn');if(fb)fb.className='map-icon-btn'+(followMe?' on':'');if(!followMe&&mapRot!==0){mapRot=0;wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}try{localStorage.setItem('wr_fme',followMe?'true':'false')}catch(e){}}
function loadFov(){try{if(localStorage.getItem('wr_fov')==='true'){showFov=true;document.getElementById('t-fov').className='sp-tog on'}if(localStorage.getItem('wr_fill')==='true'){fillFov=true;document.getElementById('t-fill').className='sp-tog on'}if(localStorage.getItem('wr_rng')==='true'){showRange=true;document.getElementById('t-rng').className='sp-tog on'}if(localStorage.getItem('wr_fme')==='true'){followMe=true;document.getElementById('follow-btn').classList.add('on')}if(localStorage.getItem('wr_dark')==='true'){darkMap=true;document.getElementById('dark-btn').classList.add('on');mapImg.style.filter='grayscale(1) brightness(0.45)'}if(localStorage.getItem('wr_rot')==='true'){mapRotating=true;document.getElementById('compass-btn').classList.add('on')}}catch(e){}}
function trot(){mapRotating=!mapRotating;document.getElementById('compass-btn').className='map-icon-btn'+(mapRotating?' on':'');if(!mapRotating){mapRot=0;var cs=document.getElementById('compass-svg');if(cs)cs.style.transform='';wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}try{localStorage.setItem('wr_rot',mapRotating?'true':'false')}catch(e){}}
function cdt(){var v=parseInt(document.getElementById('r-dt').value);opts.dt=v;document.getElementById('dt-val').textContent=v+'%';saveOpts();applyClrs()}
function cds(){var v=parseInt(document.getElementById('r-ds').value);opts.ds=v;opts.fs=Math.max(3,Math.round(v*0.8));document.getElementById('ds-val').textContent=v+'px';saveOpts();applyClrs();applyPs()}
function rngFill(el){var mn=+el.min,mx=+el.max,v=+el.value;var p=mx>mn?(v-mn)/(mx-mn)*100:0;el.style.backgroundSize=p+'% 100%'}
document.addEventListener('input',function(e){if(e.target.classList&&e.target.classList.contains('sp-rng'))rngFill(e.target)},true);
function initRng(){var rs=document.querySelectorAll('.sp-rng');for(var i=0;i<rs.length;i++)rngFill(rs[i])}
loadOpts();loadFov();loadClrs();initPickers();applyClrs();applyPs();initRng();
var sc=0.35,px=0,py=0;
function upd(){if(mapRotating&&mapRot!==0){var cr=ctr.getBoundingClientRect();var cx=cr.width/2,cy=cr.height/2;wrp.style.transform='translate('+cx+'px,'+cy+'px) rotate('+mapRot+'deg) translate('+(px-cx)+'px,'+(py-cy)+'px) scale('+sc+')'}else{wrp.style.transform='translate('+px+'px,'+py+'px) scale('+sc+')'}var go=document.getElementById('grid-overlay');if(go){var mw=2048*sc,mh=2048*sc,gc=53*sc;go.style.left=px+'px';go.style.top=py+'px';go.style.width=mw+'px';go.style.height=mh+'px';go.style.backgroundSize=gc+'px '+gc+'px'}var csv=document.getElementById('compass-svg');if(csv)csv.style.transform='rotate('+(mapRotating?-mapRot:0)+'deg)'}
upd();
if(window.name==='wr-preview'){isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map');mapImg.style.filter='grayscale(1) brightness(0.45)';darkMap=true;var dbp=document.getElementById('dark-btn');if(dbp)dbp.className='map-icon-btn on';var gop=document.getElementById('grid-overlay');if(gop)gop.style.display='none';var crp=ctr.getBoundingClientRect();sc=Math.max(crp.width,crp.height)/MS*1.05;px=crp.width/2-MS/2*sc;py=crp.height/2-MS/2*sc;upd()}
var drag=false,lx=0,ly=0,mapLock=false,userZoom=1;
function zoomBy(f){if(mapLock)return;if(followMe){userZoom=Math.min(Math.max(userZoom*f,0.35),5)}else{var r=ctr.getBoundingClientRect();var mx=r.width/2,my=r.height/2;var os=sc;sc=Math.min(Math.max(sc*f,0.05),8);px=mx-(mx-px)*(sc/os);py=my-(my-py)*(sc/os);upd();zb.textContent=Math.round(sc*100)+'%'}}
ctr.addEventListener('mousedown',function(e){if(mapLock)return;drag=true;lx=e.clientX;ly=e.clientY});
window.addEventListener('mousemove',function(e){if(!drag)return;px+=e.clientX-lx;py+=e.clientY-ly;lx=e.clientX;ly=e.clientY;upd()});
window.addEventListener('mouseup',function(){drag=false});
ctr.addEventListener('wheel',function(e){if(mapLock){e.preventDefault();return}e.preventDefault();var r=ctr.getBoundingClientRect();var mx=e.clientX-r.left,my=e.clientY-r.top;var os=sc;var d=e.deltaY>0?0.9:1.1;sc=Math.min(Math.max(sc*d,0.05),8);px=mx-(mx-px)*(sc/os);py=my-(my-py)*(sc/os);upd();zb.textContent=Math.round(sc*100)+'%'},{passive:false});
ctr.addEventListener('mousemove',function(e){var r=ctr.getBoundingClientRect();var mx=(e.clientX-r.left-px)/sc,my=(e.clientY-r.top-py)/sc;crd.textContent=Math.round(mx)+', '+Math.round(my)});
var fovG=document.getElementById('fov-g'),rngG=document.getElementById('range-g');
var FLEN=270;
function w2m(x,y){return{x:(x+mapOX-WN)/WR*MS,y:(y+mapOY-WN)/WR*MS}}
function drawFovAt(cx,cy,yaw,fov,col,fill,scale){if(fov<=0)return;var fl=FLEN*(scale||100)/100;var hr=fov/2*Math.PI/180;var a=yaw*Math.PI/180;var lx=cx+Math.cos(a-hr)*fl,ly=cy+Math.sin(a-hr)*fl;var rx=cx+Math.cos(a+hr)*fl,ry=cy+Math.sin(a+hr)*fl;var la=fov>180?1:0;var sx=cx+Math.cos(a-hr)*fl,sy=cy+Math.sin(a-hr)*fl;var ex=cx+Math.cos(a+hr)*fl,ey=cy+Math.sin(a+hr)*fl;var d='M'+cx+','+cy+' L'+sx+','+sy+' A'+fl+','+fl+' 0 '+la+',1 '+ex+','+ey+' Z';if(fill){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill',col);p.setAttribute('fill-opacity','0.1');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.4');p.setAttribute('stroke-width','1');fovG.appendChild(p)}else{var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',col);p.setAttribute('stroke-opacity','0.5');p.setAttribute('stroke-width','1');fovG.appendChild(p)}}
function drawFov(cx,cy,yaw,fov){if(!showFov||fov<=0)return;drawFovAt(cx,cy,yaw,fov,clrs.local,fillFov,opts.fsc)}
function drawRange(cx,cy){rngG.innerHTML='';if(!showRange)return;var rd=27500/WR*MS;var rc=h2r(clrs.range);var c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',cx);c.setAttribute('cy',cy);c.setAttribute('r',rd);c.setAttribute('fill','rgba('+rc+',0.06)');c.setAttribute('stroke','rgba('+rc+',0.35)');c.setAttribute('stroke-width','1.5');c.setAttribute('stroke-dasharray','6,4');if(mapRotating)c.setAttribute('transform','rotate('+(-mapRot)+' '+cx+' '+cy+')');rngG.appendChild(c)}
var pm={},pstate={},lastFrame=0,lastPC=0,lastPS='',lastPA='',lastCW='',lastLP='',hostKey=null;
var selName=null,picked=false,pickBuilt=false,lastPlayers=null,trackMsgT=0,clkOff=null;
function reopenPick(){pickBuilt=false;if(lastPlayers&&lastPlayers.length)showPick(lastPlayers);var ov=document.getElementById('pick-overlay');if(ov)ov.classList.remove('hidden')}
function finishPick(name){selName=name;picked=true;var plb=document.getElementById('pl-lbl');if(plb)plb.textContent='Player: '+(selName||'—');var pb=document.getElementById('player-btn');if(pb)pb.className='map-icon-btn on';var ov=document.getElementById('pick-overlay');if(ov)ov.classList.add('hidden')}
function togglePickFaq(){var f=document.getElementById('pick-faq');if(f)f.classList.toggle('open')}
function showTrackMsg(x){var t=document.getElementById('track-msg');if(!t)return;t.textContent='Player '+x+' not detected';t.classList.remove('on');void t.offsetWidth;t.classList.add('on');clearTimeout(trackMsgT);trackMsgT=setTimeout(function(){t.classList.remove('on')},4000)}
function pickManual(){var el=document.getElementById('pick-search');if(!el)return;var q=(el.value||'').trim();if(!q)return;var ps=lastPlayers||[],found=null,host=null;for(var i=0;i<ps.length;i++){var p=ps[i];if(!host&&(p.type==='local'||p.name==='HOST'))host=p.name;if(p.name&&p.name.toLowerCase()===q.toLowerCase())found=p.name}if(found){finishPick(found)}else{showTrackMsg(q);finishPick(host||'HOST')}}
function ss(on,txt){var el=document.getElementById('ss');if(on){el.className='nav-pill status on';el.textContent='Connected'}else{el.className='nav-pill status off';el.textContent=txt||'Disconnected'}}
function clr(){ovl.innerHTML='';pm={};pstate={};if(pcEl)pcEl.textContent='0';posEl.textContent='--';fovG.innerHTML='';rngG.innerHTML=''}
function lerp(a,b,t){return a+(b-a)*t}
function lerpAngle(a,b,t){var d=b-a;while(d>180)d-=360;while(d<-180)d+=360;return a+d*t}
function smoothFactor(speed,dt){return 1-Math.exp(-speed*dt)}
function mkLbl(p){var L=[];if(p.type==='local')return '';var isT=p.type==='team';if(isT){if(opts.teamname&&p.name)L.push(p.name)}else{var ns='';if(opts.name&&p.name)ns=p.name;if(opts.plat&&p.plat)ns+=(ns?' (':'')+(ns?p.plat+')':p.plat);if(ns)L.push(ns);var st=[];if(opts.kills)st.push('K:'+p.kills);if(opts.lvl&&p.lvl>0)st.push('L:'+p.lvl);if(st.length)L.push(st.join(' | '));if(opts.wpn&&p.wpn&&p.wpn!=='Build Tool')L.push(p.wpn);if(opts.dist)L.push(p.dist+'m')}return L.join('<br>')}
function showPick(ps){if(pickBuilt)return;var team=[],seen={};for(var i=0;i<ps.length;i++){var p=ps[i];if(p.type==='local'||p.type==='team'){var n=p.name||'Unknown';if(!seen[n]){seen[n]=1;team.push(p)}}}if(team.length===0)return;pickBuilt=true;var pov=document.getElementById('pick-overlay');if(pov)pov.classList.remove('hidden');var list=document.getElementById('pick-list');list.innerHTML='';for(var i=0;i<team.length;i++){var p=team[i];var b=document.createElement('div');b.className='pick-btn';var dot=document.createElement('div');dot.className='pick-dot';dot.style.background=p.type==='local'?clrs.local:clrs.team;var nm=document.createElement('span');nm.className='pick-name';nm.textContent=p.name||'Unknown';var tg=document.createElement('span');tg.className='pick-tag';tg.textContent=p.type==='local'?'HOST':'TEAM';b.appendChild(dot);b.appendChild(nm);b.appendChild(tg);b.setAttribute('data-name',p.name||'');b.onclick=function(){finishPick(this.getAttribute('data-name'))};list.appendChild(b)}var se=document.getElementById('pick-search');if(se)se.value='';var fq=document.getElementById('pick-faq');if(fq)fq.classList.remove('open')}
function up(ps){for(var i=0;i<ps.length;i++){if(ps[i].type==='local'){hostKey=ps[i].id||ps[i].name;break}}if(selName){for(var i=0;i<ps.length;i++){if(ps[i].name===selName){ps[i].type='local'}else if(ps[i].type==='local'){ps[i].type='team'}}}var sn={};var c=0;for(var i=0;i<ps.length;i++){var p=ps[i];var k=p.id||p.name;if(sn[k]){continue}var ib=p.bot||(p.name&&p.name.toLowerCase().indexOf('bot')!==-1);if(opts.nobots&&ib){continue}if(opts.noteam&&p.type==='team'){continue}var isSelf=opts.noself&&p.type==='local';if(!isSelf)c++;sn[k]=1;var s=pstate[k];if(!s){var mp=w2m(p.x,p.y);pstate[k]={tx:mp.x,ty:mp.y,cx:mp.x,cy:mp.y,tyaw:p.yaw||0,cyaw:p.yaw||0,fov:p.fov||0,type:p.type||'enemy',wx:p.x,wy:p.y,p:p}}else{var mp=w2m(p.x,p.y);s.tx=mp.x;s.ty=mp.y;s.tyaw=p.yaw||0;s.fov=p.fov||0;s.type=p.type||'enemy';s.wx=p.x;s.wy=p.y;s.p=p}var cls=p.type||'enemy';var m=pm[k];if(!m){m=document.createElement('div');m.className='pm '+cls;var l=document.createElement('div');l.className='pl';m.appendChild(l);ovl.appendChild(m);pm[k]=m}m.className='pm '+cls;var lbl=m.querySelector('.pl');if(lbl)lbl.innerHTML=isSelf?'':mkLbl(p)}for(var k in pm){if(!sn[k]){if(pm[k].parentNode)pm[k].parentNode.removeChild(pm[k]);delete pm[k];delete pstate[k]}}if(pcEl)pcEl.textContent=c}
function render(now){var dt=(now-lastFrame)/1000;lastFrame=now;if(dt>0.1)dt=0.1;var SP=smoothFactor(6,dt);var SR=smoothFactor(14,dt);var lx=null,ly=null,lyaw=0,lfov=0,lwx=0,lwy=0,hx=null,hy=null;var tms=[];var allk=[];for(var k in pstate){var s=pstate[k];s.cx=lerp(s.cx,s.tx,SP);s.cy=lerp(s.cy,s.ty,SP);if(hostKey&&k===(''+hostKey)){hx=s.cx;hy=s.cy}s.cyaw=lerpAngle(s.cyaw,s.tyaw,SR);var m=pm[k];if(m){m.style.left=s.cx+'px';m.style.top=s.cy+'px';m.style.display=(opts.noself&&s.type==='local')?'none':'';m.style.transform=mapRotating?'translate(-50%,-50%) rotate('+(-mapRot)+'deg)':''}if(s.type==='local'){lx=s.cx;ly=s.cy;lyaw=s.cyaw;lfov=s.fov;lwx=s.wx;lwy=s.wy}if(s.type==='team'){tms.push(s);allk.push(k)}}if(lx!==null){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];var dx=t.cx-lx,dy=t.cy-ly;if(dx*dx+dy*dy<25){var mk=pm[allk[ti]];if(mk)mk.style.display='none'}}}var hostSpec=false;if(lx!==null){for(var kk in pstate){var sp=pstate[kk];if(sp.type==='local')continue;var wdx=sp.wx-lwx,wdy=sp.wy-lwy;if(wdx*wdx+wdy*wdy<2500){hostSpec=true;break}}}if(hostSpec)hostSpecAt=now;var hd=document.getElementById('host-dead');if(hd)hd.className=((now-hostSpecAt)<700&&lobState!=='shown')?'on':'';posEl.textContent=lx!==null?Math.round(lwx)+', '+Math.round(lwy):'--';var lm=document.getElementById('lobby-msg');if(lx!==null){if(lobPX===null||Math.abs(lwx-lobPX)>30||Math.abs(lwy-lobPY)>30){lobPX=lwx;lobPY=lwy;lobStableAt=now}}else{lobStableAt=now;lobPX=null;lobPY=null}var inLob=lastPC<16&&(lobState==='shown'||(lx!==null&&(now-lobStableAt)>2500));var lb=document.getElementById('lobby-bg'),go=document.getElementById('grid-overlay');
if(inLob){if(lobState!=='shown'){lobState='shown';if(lobT){clearTimeout(lobT);lobT=0}lm.className='';lm.style.display='';if(lb)lb.style.display='none';isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map');mapImg.style.filter=darkMap?'grayscale(1) brightness(0.45)':'';if(go)go.style.display='none';wrp.style.display='';wrp.style.animation='';wrp.style.filter='blur(6px)';mapLock=true;var crl=ctr.getBoundingClientRect();sc=Math.max(crl.width,crl.height)/MS*1.05;px=crl.width/2-MS/2*sc;py=crl.height/2-MS/2*sc;upd()}}
else if(lobState==='shown'){lobState='exiting';lm.className='exiting';mapLock=false;try{setTimeout(playNotify,1250)}catch(e){}lobT=setTimeout(function(){lm.style.display='none';lm.className='';if(lb)lb.style.display='none';wrp.style.display='';wrp.style.animation='radarIn .45s ease';wrp.style.filter='';if(go)go.style.display=isBR?'none':'';lobState='hidden';lobT=0},2450)}
else if(lobState==='hidden'){if(lm.style.display!=='none')lm.style.display='none';if(lb&&lb.style.display!=='none')lb.style.display='none'}fovG.innerHTML='';if(opts.teamfov){for(var ti=0;ti<tms.length;ti++){var t=tms[ti];drawFovAt(t.cx,t.cy,t.cyaw,t.fov||80,clrs.team,opts.teamfill,opts.fsc)}}if(lx!==null&&lobState!=='shown'){if(mapRotating&&followMe){mapRot=-(lyaw+90)}else if(!followMe&&mapRotating){mapRot=0}var cs=document.getElementById('compass-svg');if(cs)cs.style.transform='rotate('+mapRot+'deg)';drawFov(lx,ly,lyaw,lfov);drawRange(hx!==null?hx:lx,hy!==null?hy:ly);if(followMe){var vr=ctr.getBoundingClientRect();var rd=27500/WR*MS*2.2;var ns=Math.min(vr.width,vr.height)/rd;sc=Math.min(Math.max(ns*userZoom,0.15),8);px=vr.width/2-lx*sc;py=vr.height/2-ly*sc;upd()}}else{rngG.innerHTML=''}requestAnimationFrame(render)}
requestAnimationFrame(render);
window.addEventListener('message',function(ev){
  var d=ev.data;
  if(!d||d.type!=='radar_frame')return;
  if(!realOrigin&&ev.origin&&ev.origin!=='null'){realOrigin=ev.origin;pingResp()}
  var f=d.data;
  ss(true);
  fpsFrames++;var fnow=performance.now();if(fnow-fpsLast>=1000){var fe=document.getElementById('inf-fps');if(fe)fe.textContent=Math.round(fpsFrames*1000/(fnow-fpsLast))+' fps';fpsFrames=0;fpsLast=fnow}
  if(f.uw)document.getElementById('inf-uw').textContent=f.uw;if(f.pa){lastPA=f.pa;document.getElementById('inf-pa').textContent=f.pa}if(f.ps!==undefined){lastPS=f.ps;document.getElementById('inf-ps').textContent=f.ps}if(f.cw!==undefined){lastCW=f.cw}if(f.lp!==undefined){lastLP=f.lp}
  if(f.pc!==undefined){lastPC=f.pc;document.getElementById('inf-pc').textContent=f.pc;if(picked&&lobState!=='shown'){var wantBR=f.pc>=62;if(wantBR&&!isBR){isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map');var go1=document.getElementById('grid-overlay');if(go1)go1.style.display='none'}else if(!wantBR&&isBR){isBR=false;mapImg.src='';mapImg.classList.add('grid-map');var go2=document.getElementById('grid-overlay');if(go2)go2.style.display=''}}}
  if(f.rd!==undefined)document.getElementById('inf-rd').textContent=f.rd+'m';
  if(f.ts){var raw=Date.now()-f.ts;if(clkOff===null||raw<clkOff)clkOff=raw;var dl=raw-clkOff;if(dl<0)dl=0;if(dl>99999)dl=99999;var de=document.getElementById('inf-delay');if(de)de.textContent=dl+' ms'}
  if(f.su!==undefined){sessBase=f.su;sessWall=performance.now()}
  if(f.players){lastPlayers=f.players;if(!picked){if(!pickBuilt){var crk=ctr.getBoundingClientRect();if(f.pc>=62){isBR=true;mapImg.src='https://fortnite-api.com/images/map.png';mapImg.classList.remove('grid-map');mapImg.style.filter='grayscale(1) brightness(0.45)';darkMap=true;var dbk=document.getElementById('dark-btn');if(dbk)dbk.className='map-icon-btn on';var gpk=document.getElementById('grid-overlay');if(gpk)gpk.style.display='none'}else{isBR=false;mapImg.src='';mapImg.classList.add('grid-map');var gpk2=document.getElementById('grid-overlay');if(gpk2)gpk2.style.display=''}sc=Math.max(crk.width,crk.height)/MS*1.05;px=crk.width/2-MS/2*sc;py=crk.height/2-MS/2*sc;upd()}showPick(f.players);return}up(f.players)}
});
</script>
</body>
</html>`;
}
