import { Building2, Car, ChevronDown, Home, LogIn, Ship, ShieldCheck, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { buildPersonalCatalog, buildPropertyCatalog, buildVehicleCatalog, CARGO_PRODUCTS } from "./catalogData.js";
import ProductionFooter from "./ProductionFooter.jsx";
import ProductionProductSection from "./ProductionProductSection.jsx";
import { clearSharedJourneyParams } from "./journeyAccess.js";
import { PRODUCTION_ASSETS, productionImageFor } from "./productionAssets.js";
import { SESSION_OPTIONS } from "./sessionConfig.js";

const HOME_SESSION_OPTIONS = SESSION_OPTIONS;

function resolveHomeSessionLabel(sessionRole) {
  return HOME_SESSION_OPTIONS.find((item) => item.key === sessionRole)?.label || "Tanpa Login Eks";
}

function resolveInitialHomeView() {
  if (typeof window === "undefined") return "home";
  return new URLSearchParams(window.location.search).get("view") === "products" ? "products" : "home";
}

function replaceHomeView(view) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (view === "products") url.searchParams.set("view", "products");
  else url.searchParams.delete("view");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

function HomeLikeHeader({
  activeView,
  sessionRole,
  onOpenHome,
  onOpenProducts,
  onSelectRole,
  onGuestLogin,
  onOpenJourney,
}) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const selectedRoleLabel = resolveHomeSessionLabel(sessionRole);
  const openSessionDestination = () => {
    if (sessionRole === "guest" || sessionRole === "guest-internal") {
      onGuestLogin(sessionRole);
      return;
    }
    onOpenJourney(sessionRole === "internal" ? "internal-workspace" : "self-care-portal");
  };

  return (
    <header className={`production-home-nav ${activeView === "home" ? "production-home-nav--home" : "production-home-nav--products"}`}>
      <div className="production-home-nav__brand">
        <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
        <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
      </div>
      <nav className="production-home-nav__center" aria-label="Navigasi utama">
        <button type="button" className={activeView === "home" ? "is-active" : ""} onClick={onOpenHome}>
          <Home size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Beranda</span>
        </button>
        <button type="button" className={activeView === "products" ? "is-active" : ""} onClick={onOpenProducts}>
          <Sparkles size={16} strokeWidth={2.4} aria-hidden="true" />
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
              {HOME_SESSION_OPTIONS.map((item) => (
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

export default function ProductionHome({
  sessionRole,
  onOpenJourney,
  onSelectRole,
  onGuestLogin,
}) {
  const [activeView, setActiveView] = useState(resolveInitialHomeView);
  const propertyItems = useMemo(
    () => ({
      safeItem: sessionRole === "internal" ? "property-internal" : "property-external",
      allRiskItem: sessionRole === "internal" ? "property-all-risk-internal" : "property-all-risk-external",
    }),
    [sessionRole],
  );
  const motorItem = useMemo(() => (sessionRole === "internal" ? "motor-internal" : "motor-external"), [sessionRole]);
  const carTloItem = useMemo(() => (sessionRole === "internal" ? "car-tlo-internal" : "car-tlo-external"), [sessionRole]);
  const carCompItem = useMemo(() => (sessionRole === "internal" ? "car-comp-internal" : ""), [sessionRole]);
  const productionPersonalProducts = useMemo(
    () => buildPersonalCatalog(sessionRole).map((item) => ({ ...item, image: productionImageFor(item) })),
    [sessionRole],
  );
  const productionPropertyProducts = useMemo(
    () => buildPropertyCatalog(propertyItems).map((item) => ({ ...item, image: productionImageFor(item) })),
    [propertyItems],
  );
  const productionVehicleProducts = useMemo(
    () => buildVehicleCatalog({ motorItem, carTloItem, carCompItem, sessionRole }).map((item) => ({ ...item, image: productionImageFor(item) })),
    [carCompItem, carTloItem, motorItem, sessionRole],
  );
  const productionCargoProducts = useMemo(
    () => CARGO_PRODUCTS.map((item) => ({ ...item, image: productionImageFor(item) })),
    [],
  );
  const openHome = () => {
    clearSharedJourneyParams();
    replaceHomeView("home");
    setActiveView("home");
    onOpenJourney("");
  };
  const openProducts = () => {
    clearSharedJourneyParams();
    replaceHomeView("products");
    setActiveView("products");
    onOpenJourney("");
  };

  return (
    <div className="production-page">
      {activeView === "home" ? (
        <main className="production-home-stage" aria-label="Beranda Asuransi Jasindo">
          <img src={PRODUCTION_ASSETS.homeHero} alt="" className="production-home-stage__image" />
          <div className="production-home-stage__overlay" aria-hidden="true" />
          <HomeLikeHeader
            activeView={activeView}
            sessionRole={sessionRole}
            onOpenHome={openHome}
            onOpenProducts={openProducts}
            onSelectRole={onSelectRole}
            onGuestLogin={onGuestLogin}
            onOpenJourney={onOpenJourney}
          />
          <section className="production-home-copy">
            <h1>#MelengkapiHidupmu</h1>
            <p>Hidup penuh rencana, lebih tenang terjaga</p>
            <button type="button" onClick={openProducts}>Cek Perlindungan</button>
          </section>
        </main>
      ) : (
        <>
          <HomeLikeHeader
            activeView={activeView}
            sessionRole={sessionRole}
            onOpenHome={openHome}
            onOpenProducts={openProducts}
            onSelectRole={onSelectRole}
            onGuestLogin={onGuestLogin}
            onOpenJourney={onOpenJourney}
          />
          <main className="production-main production-main--with-home-header">
            <h1>Pilihan Produk Asuransi Jasindo</h1>
            <ProductionProductSection
              icon={ShieldCheck}
              title="Asuransi Kecelakaan Diri"
              subtitle="Perlindungan biaya pengobatan akibat kecelakaan"
              items={productionPersonalProducts}
              onOpen={onOpenJourney}
            />
            <ProductionProductSection
              icon={Building2}
              title="Asuransi Properti"
              subtitle="Perlindungan aset rumah, bangunan, dan isi properti dari risiko yang dijamin polis."
              items={productionPropertyProducts}
              onOpen={onOpenJourney}
            />
            <ProductionProductSection
              icon={Car}
              title="Asuransi Kendaraan"
              subtitle="Perlindungan motor dan mobil dengan simulasi premi dan penawaran digital."
              items={productionVehicleProducts}
              onOpen={onOpenJourney}
            />
            <ProductionProductSection
              icon={Ship}
              title="Asuransi Pengangkutan"
              subtitle="Perlindungan barang selama proses pengiriman sesuai kondisi pertanggungan polis."
              items={productionCargoProducts}
              onOpen={onOpenJourney}
            />
          </main>
          <ProductionFooter />
        </>
      )}
    </div>
  );
}
