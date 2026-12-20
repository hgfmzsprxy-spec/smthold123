/**
 * Daily status bars for the desktop loader, built from the recorded status changes.
 *
 * One letter per day, oldest first, the last one is today:
 *   u = Updated, m = Maintenance / Updating, d = Detected, o = other status.
 * A day gets its worst status, however short it was. `down` has the recorded minutes outside Updated for
 * each day, "0,0,381,...". Time without any record counts as Updated, in the bars and in `uptime`.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
// Status changes are recorded live since this moment. Older entries were added later from changelogs: they only
// say when a product came back, not when it went down, so they cannot be used.
const TRACKING_SINCE_MS = Date.parse("2026-11-29T13:00:00Z");
export const STATUS_HISTORY_DAYS = 30;
const SEVERITY = { n: 0, u: 1, o: 2, m: 3, d: 4 };

function statusCode(value) {
  const status = String(value || "").trim().toLowerCase();
  if (!status) return "n";
  if (status === "undetected" || status === "updated" || status === "active") return "u";
  if (status === "maintenance" || status === "updating") return "m";
  if (status === "detected") return "d";
  return "o";
}

function statusChanges(events) {
  return events
    .filter((event) => event.kind === "status")
    .map((event) => ({ time: Date.parse(event.changed_at), from: event.from_status, to: event.to_status }))
    .filter((event) => !Number.isNaN(event.time))
    .sort((a, b) => a.time - b.time);
}

export function buildStatusHistory({ events, currentStatus, tzMinutes = 0, now = Date.now() }) {
  const changes = statusChanges(events);
  const segments = [];
  let start = TRACKING_SINCE_MS;
  let previous = "n";
  const closeSegment = (end, code) => {
    // When the two ends disagree, a change in between was not recorded and nobody knows when it happened.
    const known = previous === "n" || previous === code;
    segments.push({ start, end, code: known ? code : "n" });
  };
  for (const change of changes) {
    if (change.time > TRACKING_SINCE_MS) {
      closeSegment(change.time, statusCode(change.from));
      start = change.time;
    }
    previous = statusCode(change.to);
  }
  closeSegment(now, statusCode(currentStatus));

  const offset = tzMinutes * 60 * 1000;
  const today = Math.floor((now + offset) / DAY_MS);
  let history = "";
  const down = [];
  let totalDownMs = 0;
  for (let day = today - STATUS_HISTORY_DAYS + 1; day <= today; day += 1) {
    const dayStart = day * DAY_MS - offset;
    let worst = "u";
    let downMs = 0;
    for (const segment of segments) {
      const overlap = Math.min(segment.end, dayStart + DAY_MS) - Math.max(segment.start, dayStart);
      if (overlap <= 0 || segment.code === "n" || segment.code === "u") continue;
      downMs += overlap;
      if (SEVERITY[segment.code] > SEVERITY[worst]) worst = segment.code;
    }
    totalDownMs += downMs;
    down.push(downMs ? Math.max(1, Math.round(downMs / 60000)) : 0);

    const current = statusCode(currentStatus);
    if (day === today && SEVERITY[current] > SEVERITY[worst]) {
      // Down right now, but the change was not recorded: the whole day so far counts, without a duration.
      worst = current;
      totalDownMs += now - dayStart - downMs;
    }
    history += worst;
  }
  const totalMs = now - ((today - STATUS_HISTORY_DAYS + 1) * DAY_MS - offset);

  return {
    history,
    down: down.join(","),
    // Rounded down, so any downtime never shows as 100.
    uptime: String(Math.floor((1 - totalDownMs / totalMs) * 10000) / 100),
    historyEnd: new Date(today * DAY_MS).toISOString().slice(0, 10),
  };
}
