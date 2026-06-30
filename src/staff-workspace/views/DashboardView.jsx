import DashboardMenu from "../../portal/internal/menus/DashboardMenu.jsx";

export default function DashboardView({ staffRole, onNavigate }) {
  return <DashboardMenu staffRole={staffRole} onNavigate={onNavigate} />;
}
