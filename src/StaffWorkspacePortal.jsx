import React, { useCallback, useEffect, useMemo, useState } from "react";

import { buildStaffActionBadges, claimActionCount, policyActionCount, tasklistActionCount, withActionBadges } from "./staff-workspace/staffWorkspaceBadges.js";
import {
  PageShell,
  Sidebar,
  TopBar,
  WorkspaceFilters,
} from "./staff-workspace/staffWorkspaceShared";
import {
  canAccessStaffMenu,
  getAvailableStaffNavItems,
  normalizeStaffRole,
  normalizePortalMenu,
  readPortalMenu,
  replacePortalMenu,
  writePortalMenu,
} from "./staff-workspace/staffWorkspaceNavigation";
import AddPartnerView from "./staff-workspace/views/AddPartnerView";
import AddUserView from "./staff-workspace/views/AddUserView";
import ClaimHistoryView from "./staff-workspace/views/ClaimHistoryView";
import DashboardView from "./staff-workspace/views/DashboardView";
import EPolicyEvidenceView from "./staff-workspace/views/EPolicyEvidenceView";
import MasterDataView from "./staff-workspace/views/MasterDataView";
import OfferProductsView from "./staff-workspace/views/OfferProductsView";
import PolicyTransactionsView from "./staff-workspace/views/PolicyTransactionsView";
import PromotionView from "./staff-workspace/views/PromotionView";
import StaffSettingsView from "./staff-workspace/views/StaffSettingsView";
import TasklistView from "./staff-workspace/views/TasklistView";

export default function StaffWorkspacePortal({
  sessionRole = "internal",
  sessionName = "Budi Santoso",
  sessionProfile,
  onGoHome,
  onSelectSessionRole = () => {},
  onExit,
  defaultTab = "dashboard",
}) {
  const staffSessionName = sessionProfile?.name || sessionName;
  const assignedStaffRole = normalizeStaffRole(sessionProfile?.staffRole);
  const [activeStaffRole, setActiveStaffRole] = useState(assignedStaffRole);
  const staffRole = activeStaffRole;
  const staffBranch = sessionProfile?.branch || "RO Jakarta";
  const canManageUsers = ["checker", "approver"].includes(String(staffRole).toLowerCase());
  const canAccessOfferMenu = canAccessStaffMenu(staffRole, "buat-penawaran");
  const canAccessMasterData = canAccessStaffMenu(staffRole, "master-data");
  const canAccessSettings = canAccessStaffMenu(staffRole, "settings");
  const [activeMenu, setActiveMenu] = useState(() => readPortalMenu(defaultTab));
  const actionBadges = useMemo(() => buildStaffActionBadges({
    tasklist: tasklistActionCount(staffRole),
    policies: policyActionCount(staffRole),
    claims: claimActionCount(staffRole, staffBranch),
  }), [staffBranch, staffRole]);
  const availableNavItems = useMemo(
    () => withActionBadges(
      getAvailableStaffNavItems(staffRole),
      actionBadges,
    ),
    [actionBadges, staffRole],
  );
  const effectiveActiveMenu = availableNavItems.some((item) => item.key === activeMenu) ? activeMenu : "dashboard";
  const handleMenuChange = useCallback((nextMenu) => {
    const normalizedMenu = normalizePortalMenu(nextMenu);
    if (!availableNavItems.some((item) => item.key === normalizedMenu)) return;
    setActiveMenu(normalizedMenu);
    writePortalMenu(normalizedMenu);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [availableNavItems]);

  useEffect(() => {
    replacePortalMenu(readPortalMenu(defaultTab));
    const handlePopState = () => {
      setActiveMenu(readPortalMenu(defaultTab));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [defaultTab]);

  useEffect(() => {
    setActiveStaffRole(assignedStaffRole);
  }, [assignedStaffRole]);

  const content = useMemo(() => {
    if (effectiveActiveMenu === "dashboard") return <DashboardView staffRole={staffRole} onNavigate={handleMenuChange} />;
    if (effectiveActiveMenu === "tasklist") return <TasklistView staffRole={staffRole} />;
    if (effectiveActiveMenu === "buat-penawaran" && canAccessOfferMenu) return <OfferProductsView />;
    if (effectiveActiveMenu === "add-partner") return <AddPartnerView />;
    if (effectiveActiveMenu === "promotion") return <PromotionView />;
    if (effectiveActiveMenu === "epolicy") return <EPolicyEvidenceView />;
    if (effectiveActiveMenu === "transaksi-polis") return <PolicyTransactionsView staffRole={staffRole} />;
    if (effectiveActiveMenu === "riwayat-klaim") return <ClaimHistoryView staffRole={staffRole} branch={staffBranch} />;
    if (effectiveActiveMenu === "add-user" && canManageUsers) return <AddUserView />;
    if (effectiveActiveMenu === "master-data" && canAccessMasterData) return <MasterDataView />;
    if (effectiveActiveMenu === "settings" && canAccessSettings) return <StaffSettingsView sessionName={staffSessionName} />;
    return <DashboardView staffRole={staffRole} onNavigate={handleMenuChange} />;
  }, [canAccessMasterData, canAccessOfferMenu, canAccessSettings, canManageUsers, effectiveActiveMenu, handleMenuChange, staffBranch, staffRole, staffSessionName]);

  return (
    <div className="min-h-screen bg-white text-[#041E42]" style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, system-ui, sans-serif' }}>
      <TopBar sessionRole={sessionRole} onSelectSessionRole={onSelectSessionRole} onGoHome={onGoHome} />
      <Sidebar
        activeMenu={effectiveActiveMenu}
        setActiveMenu={handleMenuChange}
        navItems={availableNavItems}
        sessionName={staffSessionName}
        staffRole={staffRole}
        assignedStaffRole={assignedStaffRole}
        onStaffRoleChange={setActiveStaffRole}
        onLogout={onExit}
      />
      <PageShell>
        <WorkspaceFilters activeMenu={effectiveActiveMenu} setActiveMenu={handleMenuChange} navItems={availableNavItems} />
        {content}
      </PageShell>
    </div>
  );
}
