"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Dices,
  Equal,
  Fingerprint,
  LockKeyhole,
  LockKeyholeOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { cleanClientSeed, createSeed, drawFromSeeds, hashSeed, rollToDigits } from "../../lib/pack-proof";
import {
  CALENDAR_STREAK,
  CALENDAR_TOP_PRIZES,
  getCalendarSeason,
  getPackPeriod,
  getPrizeLabel,
  getPrizesForToday,
  getPrizeTable,
  getTotalWeight,
  PACK_PRIZES,
  pickPrize,
} from "../../lib/packs-config";
import styles from "./LootChance.module.css";

const TABS = [
  { id: "odds", label: "Odds" },
  { id: "proof", label: "Proof" },
  { id: "simulation", label: "Simulation" },
];
const LOWEST_TOP_PERCENT = CALENDAR_TOP_PRIZES[0].percent;
const SIMULATED_DRAWS = 100000;

const round = (value, digits) => Number(value.toFixed(digits));

/** The row of prizes, the same in every tab; `children` gets a prize and returns its numbers. */
function PrizeRow({ table, children }) {
  return (
    <ul className={styles.prizes}>
      {table.map((prize) => (
        <li key={prize.id} data-rarity={prize.rarity}>
          <img src={`/images/packs/${prize.id}.webp`} alt="" />
          <strong>{prize.title}</strong>
          <small>
            <em>{prize.rarity}</em> · {getPrizeLabel(prize)}
          </small>
          {children(prize)}
        </li>
      ))}
    </ul>
  );
}

/** 0–100 as a strip: which number wins which card, and where today's draw landed. */
function RollStrip({ table, roll }) {
  return (
    <div className={styles.strip} data-has-roll={roll !== null || undefined}>
      <div>
        {table.map(({ id, rarity, chance }) => (
          <i key={id} data-rarity={rarity} style={{ width: `${chance}%` }} />
        ))}
      </div>
      {roll !== null ? <b style={{ left: `${roll * 100}%` }}>{(roll * 100).toFixed(2)}</b> : null}
      <p aria-hidden="true">
        <span style={{ left: 0 }}>0</span>
        {table.map(({ id, to }) => (
          <span key={id} style={{ left: `${to}%` }}>
            {round(to, 1)}
          </span>
        ))}
      </p>
    </div>
  );
}

function Odds({ table, roll, season }) {
  return (
    <>
      <PrizeRow table={table}>
        {({ chance, from, to }) => (
          <>
            <b>{round(chance, 2)}%</b>
            <small>1 in {round(100 / chance, 2)}</small>
            <span className={styles.pill}>
              {round(from, 2)} – {round(to, 2)}
            </span>
          </>
        )}
      </PrizeRow>

      <RollStrip table={table} roll={roll} />
      <p className={styles.note}>
        A number from 0 to 100 decides the card. All three packs have the same odds.
        {season ? (
          <>
            <br />
            The {CALENDAR_STREAK}th day in a row always gives at least {LOWEST_TOP_PERCENT}% off.
          </>
        ) : null}
      </p>
    </>
  );
}

/** One of the three columns in the proof. `sign` stands between this column and the next one. */
function Step({ icon: Icon, title, text, sign: Sign, children }) {
  return (
    <li>
      <i aria-hidden="true">
        <Icon size={19} strokeWidth={1.9} />
      </i>
      <strong>{title}</strong>
      <p>{text}</p>
      {children}
      {Sign ? (
        <u aria-hidden="true">
          <Sign size={14} strokeWidth={2.6} />
        </u>
      ) : null}
    </li>
  );
}

/** 64 characters as a square of 4 × 4 groups. */
function HexSquare({ value }) {
  return (
    <code className={styles.hex}>
      {value.match(/.{1,4}/g).map((group, index) => (
        <span key={index}>{group}</span>
      ))}
    </code>
  );
}

function CopyButton({ label, value }) {
  const [isCopied, setIsCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    } catch {
      // The value stays selectable.
    }
  }

  return (
    <button type="button" className={styles.small} onClick={copy} aria-label={isCopied ? "Copied" : `Copy ${label}`}>
      {isCopied ? <Check size={13} strokeWidth={2.8} /> : <Copy size={13} />}
      {isCopied ? "Copied" : "Copy"}
    </button>
  );
}

function ProofBefore({ seedHash, clientSeed, onClientSeed, isSignedIn, selected }) {
  return (
    <>
      <ol className={styles.steps}>
        <Step icon={LockKeyhole} title="Our seed" text="Locked for today. This is its fingerprint." sign={Plus}>
          {seedHash ? (
            <>
              <HexSquare value={seedHash} />
              <CopyButton label="server seed hash" value={seedHash} />
            </>
          ) : (
            <>
              <div className={styles.well}>
                <LockKeyhole size={30} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <span className={styles.foot}>{isSignedIn ? "Not available right now" : "Log in to see it"}</span>
            </>
          )}
        </Step>
        <Step icon={UserRound} title="Your seed" text="Type anything. We cannot know it in advance." sign={Equal}>
          <input
            aria-label="Your seed"
            value={clientSeed}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => onClientSeed(cleanClientSeed(event.target.value))}
          />
          <button type="button" className={styles.small} onClick={() => onClientSeed(createSeed(8))}>
            <RefreshCw size={13} aria-hidden="true" />
            New seed
          </button>
        </Step>
        <Step icon={Sparkles} title="Your number" text="Together they give one number that decides.">
          <div className={styles.well}>
            <b>?</b>
          </div>
          <span className={styles.foot}>0 – 100</span>
        </Step>
      </ol>
      <code className={styles.formula}>
        HMAC-SHA256(our seed, &quot;{clientSeed || "your seed"}:day:{selected === null ? "pack" : selected + 1}&quot;)
      </code>
      <p className={styles.note}>After opening, our seed is revealed here and you can check the whole draw.</p>
    </>
  );
}

/** Calculates the draw again in this browser and compares every step. */
async function checkDraw({ proof, prizeId, license }, seenHash) {
  const [hash, draw] = await Promise.all([hashSeed(proof.serverSeed), drawFromSeeds(proof)]);
  return [
    [seenHash ? "Same hash as before opening" : "Seed matches its hash", hash === (seenHash || proof.hash)],
    [`Both seeds give ${(draw.roll * 100).toFixed(4)}`, draw.roll === proof.roll],
    [
      license ? "Card and license match" : "Number lands on your card",
      draw.prize.id === prizeId && draw.license?.product === license?.product && draw.license?.variant === license?.variant,
    ],
  ];
}

function ProofAfter({ table, pack, seenHash }) {
  const [steps, setSteps] = useState(null);
  const [error, setError] = useState("");
  const { proof } = pack;
  const won = table.find(({ id }) => id === pack.prizeId);

  async function handleCheck() {
    setError("");
    try {
      setSteps(await checkDraw(pack, seenHash));
    } catch {
      setError("This browser could not do the calculation.");
    }
  }

  return (
    <>
      <ol className={styles.steps}>
        <Step icon={Fingerprint} title="Hash" text="Shown before the draw">
          <HexSquare value={proof.hash} />
          <CopyButton label="server seed hash" value={proof.hash} />
        </Step>
        <Step icon={LockKeyholeOpen} title="Our seed" text="Revealed after the draw">
          <HexSquare value={proof.serverSeed} />
          <CopyButton label="server seed" value={proof.serverSeed} />
        </Step>
        <Step icon={UserRound} title="Your side" text="Chosen by you">
          <dl className={styles.well}>
            <dt>Seed</dt>
            <dd>{proof.clientSeed}</dd>
            <dt>Day</dt>
            <dd>{proof.day}</dd>
            <dt>Pack</dt>
            <dd>{proof.pack}</dd>
          </dl>
          <CopyButton label="your seed, day and pack" value={`${proof.clientSeed}:${proof.day}:${proof.pack}`} />
        </Step>
      </ol>

      <div className={styles.result} data-rarity={pack.rarity}>
        <p>
          <small>First 13 digits of the HMAC</small>
          <code>{rollToDigits(proof.roll)}</code>
        </p>
        <p>
          <small>÷ 16¹³ × 100</small>
          <strong>{(proof.roll * 100).toFixed(4)}</strong>
        </p>
        <p>
          <small>{won ? `Wins from ${round(won.from, 2)} to ${round(won.to, 2)}` : "Your card"}</small>
          <span>
            <img src={`/images/packs/${pack.prizeId}.webp`} alt="" />
            {pack.title}
          </span>
        </p>
      </div>
      <RollStrip table={table} roll={proof.roll} />

      {steps ? (
        <ul className={styles.checks} role="status">
          {steps.map(([text, isRight]) => (
            <li key={text} data-right={isRight}>
              {isRight ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <X size={14} strokeWidth={3} aria-hidden="true" />}
              {text}
              <span className={styles.hidden}>{isRight ? ": correct" : ": does not match"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className={styles.main} onClick={handleCheck}>
          <ShieldCheck size={16} aria-hidden="true" />
          Verify in this browser
        </button>
      )}
      {error ? (
        <p role="alert" className={styles.missing}>
          {error}
        </p>
      ) : null}
    </>
  );
}

function Proof({ table, pack, seenHash, ...before }) {
  if (!pack) return <ProofBefore {...before} />;
  if (pack.proof) return <ProofAfter table={table} pack={pack} seenHash={seenHash} />;
  return <p className={styles.note}>This card was drawn before draws could be checked. Tomorrow&apos;s pack will have its proof here.</p>;
}

/** Many draws at once with random numbers from this browser, against the same table as the real draw. */
function simulate(prizes) {
  const total = getTotalWeight(prizes);
  const numbers = new Uint32Array(SIMULATED_DRAWS / 10); // one request may not be larger than 64 KB
  const counts = {};
  for (let batch = 0; batch < 10; batch += 1) {
    crypto.getRandomValues(numbers);
    for (const number of numbers) {
      const { id } = pickPrize((number / 2 ** 32) * total, prizes);
      counts[id] = (counts[id] || 0) + 1;
    }
  }
  return counts;
}

function Simulation({ table }) {
  const [counts, setCounts] = useState(null);
  const total = SIMULATED_DRAWS.toLocaleString("en-US");

  return (
    <>
      <p className={styles.note}>
        {total} test draws on your device, with the same table as the real draw.
        <br />
        The results should come out close to the odds.
      </p>
      <PrizeRow table={table}>
        {({ id, chance }) => {
          const count = counts?.[id] || 0;
          const share = (count / SIMULATED_DRAWS) * 100;
          return (
            <>
              <b>{counts ? `${share.toFixed(2)}%` : "–"}</b>
              <small>odds {round(chance, 2)}%</small>
              <span className={styles.pill}>
                {counts ? `${share >= chance ? "+" : "−"}${Math.abs(share - chance).toFixed(2)}` : "–"}
              </span>
              <small>{counts ? count.toLocaleString("en-US") : "0"} draws</small>
            </>
          );
        }}
      </PrizeRow>
      <button type="button" className={styles.main} onClick={() => setCounts(simulate(table))}>
        <Dices size={16} aria-hidden="true" />
        {counts ? "Run again" : `Run ${total} draws`}
      </button>
    </>
  );
}

/** Slides up from the bottom of the pack screen: today's odds, the proof of the draw and a simulation. */
export default function LootChance({ openedDays, now, isOpen, onToggle, isHidden, pack, ...proofProps }) {
  const [tab, setTab] = useState("odds");
  const season = getCalendarSeason(now);
  // The rule for today only looks at earlier days, also once today's pack is open.
  const today = getPackPeriod(now).id;
  const used = pack?.proof?.prizes.map((option) => ({ ...PACK_PRIZES.find((prize) => prize.id === option.id), ...option }));
  const table = getPrizeTable(used || getPrizesForToday(season, openedDays.filter((day) => day !== today)));

  return (
    <aside className={styles.drawer} data-open={isOpen || undefined} data-hidden={isHidden || undefined}>
      <button
        type="button"
        className={styles.handle}
        aria-label="LootChance"
        aria-expanded={isOpen}
        aria-controls="loot-chance"
        onClick={onToggle}
      >
        {isOpen ? (
          <ChevronDown size={20} aria-hidden="true" />
        ) : (
          <>
            <ChevronUp size={16} aria-hidden="true" />
            LootChance
            <ChevronUp size={16} aria-hidden="true" />
          </>
        )}
      </button>

      <div id="loot-chance" className={styles.panel} inert={!isOpen}>
        <header>
          <h3>LootChance</h3>
          <span>
            <ShieldCheck size={13} aria-hidden="true" />
            Provably fair
          </span>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="LootChance">
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls="loot-chance-content" onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>

        <div id="loot-chance-content" className={styles.content} role="tabpanel" key={tab}>
          {tab === "odds" ? <Odds table={table} roll={pack?.proof?.roll ?? null} season={season} /> : null}
          {tab === "proof" ? <Proof table={table} pack={pack} {...proofProps} /> : null}
          {tab === "simulation" ? <Simulation table={table} /> : null}
        </div>
      </div>
    </aside>
  );
}
