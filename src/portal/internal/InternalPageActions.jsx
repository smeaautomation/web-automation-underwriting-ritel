import React, { useState } from "react";

import { ToolbarIconButton, ToolbarRoleMenu } from "../../components/ToolbarControls.jsx";
import { INTERNAL_ROLE_OPTIONS, internalRoleLabel, simulateInternalMenu } from "./internalRoleTools.js";

export function InternalPageActions({ roleView, onRoleChange, simulationKey = "internal-menu", disabled = false }) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-2 pt-1 lg:pt-0">
      <ToolbarIconButton title="Simulasi isi semua field" disabled={disabled} onClick={() => simulateInternalMenu(simulationKey, roleView)} />
      <ToolbarRoleMenu
        title={`View as ${internalRoleLabel(roleView)}`}
        open={roleMenuOpen}
        onToggle={() => setRoleMenuOpen((value) => !value)}
        disabled={disabled}
        options={INTERNAL_ROLE_OPTIONS}
        selectedKey={roleView}
        onSelect={(role) => {
          onRoleChange(role);
          setRoleMenuOpen(false);
        }}
      />
    </div>
  );
}
