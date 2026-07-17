import { ChevronDown, Home, LogIn, Share2 } from "lucide-react";
import { useState } from "react";
import { SESSION_OPTIONS } from "./sessionConfig.js";
import { PRODUCTION_ASSETS } from "./productionAssets.js";

export default function ProductionHeader({
  sessionRole,
  sessionName,
  onOpenProducts,
  onSelectRole,
  onGuestLogin,
  onOpenJourney,
  onSimulate = null,
}) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const selectedRoleLabel = SESSION_OPTIONS.find((item) => item.key === sessionRole)?.label || "Tanpa Login Eks";
  const openSessionDestination = () => {
    if (sessionRole === "guest" || sessionRole === "guest-internal") {
      onGuestLogin?.(sessionRole);
      return;
    }
    onOpenJourney?.(sessionRole === "internal" ? "internal-workspace" : "self-care-portal");
  };

  return (
    <header className="production-home-nav production-home-nav--products">
      <div className="production-home-nav__brand">
        <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
        <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
      </div>

      <nav className="production-home-nav__center" aria-label="Navigasi utama">
        <button type="button" onClick={() => { window.location.href = "https://esppa.asuransijasindo.co.id/"; }}>
          <Home size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Beranda</span>
        </button>
        <button type="button" className="is-active" onClick={() => { onOpenProducts(); }}>
          <Share2 size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Produk</span>
        </button>
      </nav>

      <div className="production-home-nav__actions">
        <div className="production-view-as">
          <button
            type="button"
            className="production-view-as__button"
            aria-label={`Pilih akses: ${selectedRoleLabel}`}
            aria-expanded={roleMenuOpen}
            aria-haspopup="menu"
            onClick={() => setRoleMenuOpen((value) => !value)}
          >
            <span className="production-view-as__label">Akses</span>
            <span className="production-view-as__value">{selectedRoleLabel}</span>
            <ChevronDown size={15} strokeWidth={2.4} className={`production-view-as__chevron ${roleMenuOpen ? "is-open" : ""}`} aria-hidden="true" />
          </button>
          {roleMenuOpen ? (
            <div className="production-menu production-menu--role" role="menu" aria-label="Pilih akses">
              {SESSION_OPTIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={sessionRole === item.key}
                  onClick={() => {
                    setRoleMenuOpen(false);
                    onSelectRole(item.key);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button type="button" className="production-home-language" aria-label="Bahasa Indonesia">
          <span className="production-language__flag" aria-hidden="true" />
          <span>ID</span>
        </button>
        <button type="button" className="production-home-login" onClick={openSessionDestination}>
          <LogIn size={18} strokeWidth={2.4} aria-hidden="true" />
          <span>Masuk</span>
        </button>
      </div>
    </header>
  );
}
