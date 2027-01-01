import { Suspense } from "react";
import { GateSkeleton } from "../components/Skeleton";
import SiteAccessGate from "./SiteAccessGate";

export default function SiteAccessPage() {
  return (
    <Suspense
      fallback={
        <div className="site-access-screen">
          <GateSkeleton />
        </div>
      }
    >
      <SiteAccessGate />
    </Suspense>
  );
}
