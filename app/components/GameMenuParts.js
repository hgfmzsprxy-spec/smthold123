"use client";

import { Brush, Check, ChevronDown, CircleHelp, Cpu, Crosshair, Search, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./MenuShowcase.module.css";

export const BONES = ["Head", "Torso", "Hip", "Pelvis", "Closest"];
export const WEAPONS = ["PUMP", "SMG", "RIFLE", "PISTOL", "SNIPER"];
export const TENTH = { step: 0.1, digits: 1 };
export const colorId = (id, index) => `${id}Color${index}`;

const NOTE_ICONS = { help: CircleHelp, cpu: Cpu, warning: TriangleAlert };

/** The small sign behind a name: a tip, "needs more CPU", or a warning that depends on the value. */
function Note({ kind, tip, when, value }) {
  if (!kind || (when && !when(value))) return null;
  const Icon = NOTE_ICONS[kind];
  return (
    <em className={styles.note} data-kind={kind} title={tip}>
      <Icon aria-hidden="true" />
    </em>
  );
}

const MOUSE_KEYS = { 1: "M3", 2: "M2", 3: "M4", 4: "M5" }; // The left button only starts and stops the choice.

/** Click it, then press a key or another mouse button; Escape or a second click keeps the old one. */
export function KeyButton({ id, label, menu }) {
  const [isWaiting, setIsWaiting] = useState(false);
  const { set } = menu;

  useEffect(() => {
    if (!isWaiting) return undefined;
    function finish(event, key) {
      event.preventDefault();
      event.stopPropagation();
      if (key) set(id, key);
      setIsWaiting(false);
    }
    const handleKey = (event) => {
      const name = event.key === " " ? "Space" : event.key;
      finish(event, event.key === "Escape" ? null : name.slice(0, 5).toUpperCase());
    };
    const handleMouse = (event) => {
      if (event.button) finish(event, MOUSE_KEYS[event.button]);
      else if (!event.target.closest(`.${styles.key}`)) setIsWaiting(false);
    };
    window.addEventListener("keydown", handleKey, true);
    window.addEventListener("mousedown", handleMouse, true);
    return () => {
      window.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("mousedown", handleMouse, true);
    };
  }, [id, isWaiting, set]);

  return (
    <span className={styles.keySlot}>
      <button
        type="button"
        className={styles.key}
        aria-label={`${label}: ${menu.values[id]}`}
        onClick={() => setIsWaiting(!isWaiting)}
      >
        {isWaiting ? "..." : menu.values[id]}
      </button>
    </span>
  );
}

export function Toggle({ name, id, colors = [], keyId, note, menu }) {
  const { values, set } = menu;
  return (
    <div className={styles.row} data-on={values[id] || undefined}>
      <button type="button" role="checkbox" aria-checked={values[id]} onClick={() => set(id, !values[id])}>
        <i>{values[id] ? <Check strokeWidth={3} aria-hidden="true" /> : null}</i>
        {name}
        <Note {...note} value={values[id]} />
      </button>
      {keyId ? <KeyButton id={keyId} label={`${name} key`} menu={menu} /> : null}
      {colors.map((_, index) => {
        const color = colorId(id, index);
        return (
          <label key={color} className={styles.color} style={{ "--color": values[color] }}>
            <input
              type="color"
              value={values[color]}
              aria-label={`${name} color`}
              onChange={(event) => set(color, event.target.value)}
            />
          </label>
        );
      })}
    </div>
  );
}

/** A colour without a switch. */
export function Tint({ name, id, menu }) {
  const value = menu.values[id];
  return (
    <div className={`${styles.row} ${styles.tint}`} data-on>
      <span>{name}</span>
      <label className={styles.color} style={{ "--color": value }}>
        <input type="color" value={value} aria-label={`${name} color`} onChange={(event) => menu.set(id, event.target.value)} />
      </label>
    </div>
  );
}

export function Slider({ name, id, min, max, step = 1, digits = 0, unit = "", format, note, menu }) {
  const value = menu.values[id];
  return (
    <label className={styles.slider} style={{ "--share": (value - min) / (max - min) }}>
      <span>
        {name}
        <i />
        <small>{format ? format(value) : `${value.toFixed(digits)}${unit}`}</small>
        <Note {...note} value={value} />
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => menu.set(id, Number(event.target.value))}
      />
    </label>
  );
}

export function Choice({ name, id, options, note, menu }) {
  return (
    <label className={styles.choice}>
      <b>
        {name}
        <Note {...note} value={menu.values[id]} />
      </b>
      <span>
        <select value={menu.values[id]} onChange={(event) => menu.set(id, event.target.value)}>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </span>
    </label>
  );
}

export function WeaponConfig({ menu }) {
  const picked = menu.values.weaponPicked;
  return (
    <>
      <Toggle name="Enable Weapon Config" id="weaponConfig" menu={menu} />
      {menu.values.weaponConfig ? (
        <>
          <div className={styles.selector}>
            Configured Weapon:
            <span>
              {WEAPONS.map((name) => (
                <button key={name} type="button" aria-pressed={name === picked} onClick={() => menu.set("weaponPicked", name)}>
                  {name}
                </button>
              ))}
            </span>
          </div>
          <Slider name="Smoothness" id={`${picked}Smoothness`} min={0} max={100} {...TENTH} menu={menu} />
          <Slider name="FOV" id={`${picked}Fov`} min={0} max={500} menu={menu} />
          <Choice name="Aimbone" id={`${picked}Bone`} options={BONES} menu={menu} />
        </>
      ) : null}
    </>
  );
}

const formatSession = (seconds) => {
  const two = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours ? `${hours}:${two(minutes)}:${two(seconds % 60)}` : `${minutes}:${two(seconds % 60)}`;
};

/** Only looks like a session: nothing is sent or opened from this page. */
export function OnlineRadar({ menu }) {
  const { sessionStart, setSessionStart } = menu;
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!sessionStart) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [sessionStart]);

  const isActive = Boolean(sessionStart);
  return (
    <>
      <p className={styles.info}>
        Session: <b data-tone={isActive ? "good" : "bad"}>{isActive ? "Active" : "Inactive"}</b>
      </p>
      <p className={styles.info}>
        Session Time: <b>{isActive ? formatSession(Math.max(0, Math.floor((now - sessionStart) / 1000))) : "--"}</b>
      </p>
      <p className={styles.info}>
        Hash: <b data-tone={isActive ? "gold" : undefined}>{isActive ? "demo" : "Not Configured"}</b>
      </p>
      <button type="button" className={styles.button} onClick={() => setSessionStart(isActive ? 0 : Date.now())}>
        {isActive ? "Stop Session" : "Start Session"}
      </button>
    </>
  );
}

export function QrCode({ menu }) {
  return (
    <p className={styles.hint}>
      {menu.sessionStart ? "Your QR code shows up" : "Start a session to"}
      <br />
      {menu.sessionStart ? "here in the app" : "generate QR code"}
    </p>
  );
}

export function MenuKey({ isLast, menu }) {
  return (
    <div className={`${styles.row} ${styles.menuKey}`} data-on data-last={isLast || undefined}>
      Menu Key
      <KeyButton id="menuKey" label="Menu key" menu={menu} />
    </div>
  );
}

export function Subscription({ canUnload, menu }) {
  return (
    <div className={styles.subscription}>
      <p>
        <i aria-hidden="true">U</i>
        <span>
          <span>Welcome! </span>
          User
          <b data-tone="good">Lifetime</b>
        </span>
      </p>
      <dl>
        <div>
          <dt>Time Left</dt>
          <dd>Unlimited</dd>
        </div>
        <div>
          <dt>Expiry Date</dt>
          <dd>Unlimited</dd>
        </div>
      </dl>
      {canUnload ? (
        <button type="button" className={styles.button} onClick={menu.unload}>
          UNLOAD
        </button>
      ) : null}
    </div>
  );
}

export function Unload({ menu }) {
  return (
    <button type="button" className={styles.button} onClick={menu.unload}>
      Unload
    </button>
  );
}

// [group, name, picture]
const VEHICLES = [
  ["Normal", "Buletti Soltempra", "buletti-soltempra"],
  ["Normal", "Fukurou Spark", "fukurou-spark"],
  ["Normal", "Fukurou Tensa", "fukurou-tensa"],
  ["Normal", "Longhorn Titan", "longhorn-titan"],
  ["Normal", "Longhorn Van", "longhorn-van"],
  ["Normal", "Longhorn Wild", "longhorn-wild"],
  ["Normal", "Royal E", "royal-e"],
  ["Normal", "Royal J", "royal-j"],
  ["Normal", "Romanov R8 (heli)", "romanov-r8"],
  ["Normal", "Romanov R22 (heli)", "romanov-r22"],
  ["Police", "Police Car", "police-car"],
  ["Police", "Police Longhorn Wild", "police-longhorn-wild"],
  ["Police", "Police Longhorn Outrider", "longhorn-outrider"],
  ["Police", "Police Romanov R22 (heli)", "police-romanov-r22"],
  ["Police", "Longhorn Guard (police)", "longhorn-guard"],
  ["Police", "Longhorn Outrider (police)", "longhorn-outrider"],
].map(([group, name, picture]) => ({ id: `vehicle${name}`, group, name, picture }));
export const vehicleStart = Object.fromEntries(VEHICLES.map(({ id }) => [id, true]));

/** One switch per model, and one for all of them. */
export function VehicleFilter({ menu }) {
  const all = VEHICLES.every(({ id }) => menu.values[id]);
  const setAll = () => menu.setValues((current) => ({ ...current, ...Object.fromEntries(VEHICLES.map(({ id }) => [id, !all])) }));
  return (
    <>
      <Toggle name="Enable All" id="all" menu={{ values: { all }, set: setAll }} />
      {["Normal", "Police"].map((group) => (
        <div key={group} className={styles.vehicles}>
          <p>{group}</p>
          {VEHICLES.filter((vehicle) => vehicle.group === group).map(({ id, name, picture }) => (
            <div key={id}>
              <img src={`/images/showcase-vehicles/${picture}.webp`} alt="" loading="lazy" draggable={false} />
              <Toggle name={name} id={id} menu={menu} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

export function ConfigActions({ menu }) {
  const { configs, setConfigs, configName, setConfigName, values, setValues } = menu;
  const name = configName.trim();
  const saved = configs.find((config) => config.name === name);
  return (
    <div className={styles.configs}>
      <label>
        Config Name
        <input
          type="text"
          value={configName}
          maxLength={24}
          placeholder="type config name..."
          onChange={(event) => setConfigName(event.target.value)}
        />
      </label>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          if (!name) return;
          setConfigs(saved ? configs.map((config) => (config === saved ? { name, values } : config)) : [...configs, { name, values }]);
        }}
      >
        Save Config
      </button>
      <button type="button" className={styles.button} onClick={() => saved && setValues(saved.values)}>
        Load Config
      </button>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          if (!saved) return;
          const rest = configs.filter((config) => config !== saved);
          setConfigs(rest);
          setConfigName(rest[0]?.name || "");
        }}
      >
        Delete
      </button>
    </div>
  );
}

export function ConfigList({ menu }) {
  if (!menu.configs.length) return <p className={styles.hint}>No configs found</p>;
  return (
    <div className={styles.configList}>
      {menu.configs.map(({ name }) => (
        <button key={name} type="button" aria-pressed={name === menu.configName} onClick={() => menu.setConfigName(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export function Lines({ lines }) {
  return (
    <p className={styles.lines}>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </p>
  );
}

// Made-up players: [name, platform, kills, level]
const PLAYERS = [
  ["Player 1", "Steam", 7, 214],
  ["Player 2", "Battle.net", 4, 88],
  ["Player 3", "Xbox", 11, 341],
  ["Player 4", "PlayStation", 2, 57],
  ["Player 5", "Steam", 0, 129],
  ["Player 6", "PlayStation", 5, 196],
  ["Player 7", "Xbox", 3, 73],
  ["Player 8", "Battle.net", 9, 402],
];

/** Own aim speed or own colours for one player. */
function PlayerSettings({ player, kind, onClose, menu }) {
  const id = `${player}${kind}`;
  const values = { [id]: false, [`${id}Smoothing`]: 7.5, [`${id}Visible`]: "#ff2424", [`${id}Invisible`]: "#989898", ...menu.values };
  const own = { ...menu, values };
  return (
    <div className={styles.playerSettings}>
      <p>
        {player}
        <button type="button" aria-label="Close" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </p>
      <Toggle name={kind === "Aim" ? "Custom Smooth" : "Custom Colors"} id={id} menu={own} />
      {values[id] && kind === "Aim" ? <Slider name="Smoothing" id={`${id}Smoothing`} min={0} max={30} {...TENTH} menu={own} /> : null}
      {values[id] && kind === "Colors"
        ? ["Visible", "Invisible"].map((name) => <Tint key={name} name={name} id={`${id}${name}`} menu={own} />)
        : null}
    </div>
  );
}

export function LobbyData({ menu }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const query = search.trim().toLowerCase();
  const players = PLAYERS.filter((player) => player.some((cell) => String(cell).toLowerCase().includes(query)));
  return (
    <div className={styles.lobby}>
      <Toggle name="Show Lobby Data" id="lobbyData" note={{ kind: "cpu" }} menu={menu} />
      <div className={styles.lobbyBar}>
        Players: {PLAYERS.length}
        <label>
          <Search aria-hidden="true" />
          <input type="text" value={search} placeholder="Search..." aria-label="Search players" onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      {menu.values.lobbyData ? (
        <table>
          <thead>
            <tr>
              {["Actions", "Name", "Platform", "Kills", "Level"].map((name) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.map(([name, ...cells]) => (
              <tr key={name}>
                <td>
                  <button type="button" aria-label={`Aim settings for ${name}`} onClick={() => setOpen({ player: name, kind: "Aim" })}>
                    <Crosshair aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={`Colors for ${name}`} onClick={() => setOpen({ player: name, kind: "Colors" })}>
                    <Brush aria-hidden="true" />
                  </button>
                </td>
                <td>{name}</td>
                {cells.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {menu.values.lobbyData && open ? <PlayerSettings {...open} onClose={() => setOpen(null)} menu={menu} /> : null}
    </div>
  );
}
