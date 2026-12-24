import WindowsPage from "../../components/WindowsPage";
import { createSiteMetadata } from "../../../lib/site-metadata";

export const metadata = createSiteMetadata({
  pageTitle: "Supported Windows Versions",
  path: "/windows",
});

export default function Page() {
  return <WindowsPage />;
}
