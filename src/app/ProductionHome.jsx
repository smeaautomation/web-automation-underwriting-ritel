import { Building2, Car, Home, LogIn, ShieldCheck, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { buildPersonalCatalog, buildPropertyCatalog, buildVehicleCatalog } from "./catalogData.js";
import ProductionFooter from "./ProductionFooter.jsx";
import ProductionProductSection from "./ProductionProductSection.jsx";
import { clearSharedJourneyParams } from "./journeyAccess.js";
import { PRODUCTION_ASSETS, productionImageFor } from "./productionAssets.js";

function HomeLikeHeader({ activeView, onOpenHome, onOpenProducts, onGuestLogin }) {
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
        <button type="button" className="production-home-language" aria-label="Bahasa Indonesia">
          <span className="production-language__flag" aria-hidden="true" />
          <span>ID</span>
        </button>
        <button type="button" className="production-home-login" onClick={onGuestLogin}>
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
  onGuestLogin,
}) {
  const [activeView, setActiveView] = useState("home");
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
  const openHome = () => {
    clearSharedJourneyParams();
    setActiveView("home");
    onOpenJourney("");
  };
  const openProducts = () => {
    clearSharedJourneyParams();
    setActiveView("products");
    onOpenJourney("");
  };

  return (
    <div className="production-page">
      {activeView === "home" ? (
        <main className="production-home-stage" aria-label="Beranda Asuransi Jasindo">
          <img src={PRODUCTION_ASSETS.homeHero} alt="" className="production-home-stage__image" />
          <div className="production-home-stage__overlay" aria-hidden="true" />
          <HomeLikeHeader activeView={activeView} onOpenHome={openHome} onOpenProducts={openProducts} onGuestLogin={onGuestLogin} />
          <section className="production-home-copy">
            <h1>#MelengkapiHidupmu</h1>
            <p>Hidup penuh rencana, lebih tenang terjaga</p>
            <button type="button" onClick={openProducts}>Cek Perlindungan</button>
          </section>
        </main>
      ) : (
        <>
          <HomeLikeHeader activeView={activeView} onOpenHome={openHome} onOpenProducts={openProducts} onGuestLogin={onGuestLogin} />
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
          </main>
          <ProductionFooter />
        </>
      )}
    </div>
  );
}
