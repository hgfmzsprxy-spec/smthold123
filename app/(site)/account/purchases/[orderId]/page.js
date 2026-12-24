import { AccountPurchase } from "../../../../components/AccountPage";

export default async function Page({ params }) {
  const { orderId } = await params;
  return <AccountPurchase key={orderId} orderId={orderId} />;
}
