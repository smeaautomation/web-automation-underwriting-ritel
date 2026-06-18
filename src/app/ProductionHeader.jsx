import { Home, Share2 } from "lucide-react";
import { useState } from "react";
import { ToolbarRoleMenu } from "../components/ToolbarControls.jsx";
import LoginMenu from "./LoginMenu.jsx";
import { SESSION_OPTIONS } from "./sessionConfig.js";
import { resolveRoleLabel } from "./journeyAccess.js";
import { PRODUCTION_ASSETS } from "./productionAssets.js";

export default function ProductionHeader({
  sessionRole,
  sessionName,
  onOpenProducts,
  onSelectRole,
  onGuestLogin,
  onOpenJourney,
}) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  return (
    <header className="production-header">
      <div className="production-header__inner">
        <div className="production-header__brand">
          <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
          <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
        </div>

        <nav className="production-nav" aria-label="Navigasi utama">
          <button
            type="button"
            className="production-nav__item"
            onClick={() => {
              window.location.href = "https://esppa.asuransijasindo.co.id/";
            }}
          >
            <Home size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            className="production-nav__item is-active"
            onClick={() => {
              onOpenProducts();
            }}
          >
            <Share2 size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Produk</span>
          </button>
        </nav>

        <div className="production-actions">
          <ToolbarRoleMenu
            title={`View as ${resolveRoleLabel(sessionRole)}`}
            open={roleMenuOpen}
            onToggle={() => setRoleMenuOpen((value) => !value)}
            options={SESSION_OPTIONS}
            selectedKey={sessionRole}
            onSelect={(role) => {
              setRoleMenuOpen(false);
              onSelectRole(role);
            }}
            className="production-role-switcher"
            menuClassName="production-role-switcher__menu"
          />
          <button type="button" className="production-language" aria-label="Bahasa Indonesia">
            <span className="production-language__flag" aria-hidden="true" />
            <span>ID</span>
          </button>
          <LoginMenu
            sessionRole={sessionRole}
            sessionName={sessionName}
            onGuestLogin={onGuestLogin}
            onOpenJourney={onOpenJourney}
            onBeforeOpen={() => {}}
          />
        </div>
      </div>
    </header>
  );
}
