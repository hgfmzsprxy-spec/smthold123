import WebRadarClient from "./WebRadarClient";
import { createSiteMetadata } from "../../../lib/site-metadata";

export const metadata = createSiteMetadata({
  title: "Web Radar",
  description: "Real-time game radar viewer",
  path: "/web-radar",
});

export default function WebRadarPage() {
  return <WebRadarClient />;
}
