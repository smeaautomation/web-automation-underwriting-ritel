import TransactionsMenu from "../../portal/internal/menus/TransactionsMenu.jsx";

export default function PolicyTransactionsView({ staffRole = "Maker" }) {
  return <TransactionsMenu staffRole={staffRole} />;
}
