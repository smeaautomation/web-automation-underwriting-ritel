import React, { useState } from "react";

import { InternalPageActions } from "../InternalPageActions.jsx";
import { normalizeInternalRole } from "../internalRoleTools.js";
import { StaffListView } from "../menuShared.jsx";

export default function SettingsMenu({ sessionName, staffRole = "Maker" }) {
  const [roleView, setRoleView] = useState(() => normalizeInternalRole(staffRole));
  const settings = [
    { title: "Profil Staff", sub: sessionName, value: "Internal", status: "Aktif" },
    { title: "Notifikasi Tasklist", sub: "Pengingat pekerjaan dan tindak lanjut nasabah.", value: "Email + Portal", status: "Aktif" },
    { title: "Preferensi Tampilan", sub: "Mode ringkas untuk daftar kerja operasional.", value: "Default", status: "Aktif" },
  ];
  return <StaffListView page={{ label: "Setelan", subtitle: "Pengaturan akun internal, notifikasi, dan preferensi portal kerja.", action: <InternalPageActions roleView={roleView} simulationKey="setelan" onRoleChange={setRoleView} /> }} items={settings} />;
}
