import WebRadarClient from "../WebRadarClient";

export default async function WebRadarHashPage({ params }) {
  const { hash } = await params;
  return <WebRadarClient initialHash={hash} />;
}
