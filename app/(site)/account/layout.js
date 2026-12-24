import { AccountShell } from "../../components/AccountPage";
import { createSiteMetadata } from "../../../lib/site-metadata";

export const metadata = {
  ...createSiteMetadata({ pageTitle: "Account", path: "/account" }),
  robots: { index: false, follow: false },
};

export default function Layout({ children }) {
  return <AccountShell>{children}</AccountShell>;
}
