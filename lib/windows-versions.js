/*
 * Windows versions, for the page /windows and the setup guide.
 * `supported` is true or false for all products. When only some products work on a version, give a list of their
 * slugs instead, e.g. supported: ["rob-run", "apex-legends"].
 */
const SPOOFERS = ["permanent-spoofer", "temporary-spoofer"];
const PERMANENT_SPOOFER = ["permanent-spoofer"];

export const WINDOWS_11 = [
  { version: "25H2", build: "26200", supported: true },
  { version: "24H2", build: "26100", supported: true },
  { version: "23H2", build: "22631", supported: true },
  { version: "22H2", build: "22621", supported: true },
  { version: "21H2", build: "22000", supported: true },
];

export const WINDOWS_10 = [
  { version: "22H2", build: "19045", supported: true },
  { version: "21H2", build: "19044", supported: true },
  { version: "21H1", build: "19043", supported: true },
  { version: "20H2", build: "19042", supported: true },
  { version: "2004", build: "19041", supported: SPOOFERS },
  { version: "1909", build: "18363", supported: SPOOFERS },
  { version: "1903", build: "18362", supported: SPOOFERS },
  { version: "1809", build: "17763", supported: PERMANENT_SPOOFER },
  { version: "1803", build: "17134", supported: PERMANENT_SPOOFER },
  { version: "1709", build: "16299", supported: false },
  { version: "1703", build: "15063", supported: false },
  { version: "1607", build: "14393", supported: false },
  { version: "1511", build: "10586", supported: false },
];

export function isWindowsSupported({ supported }, slug) {
  return Array.isArray(supported) ? supported.includes(slug) : supported;
}
