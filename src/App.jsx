import { useEffect, useMemo, useState } from "react";
import JourneyRouter from "./app/JourneyRouter.jsx";
import ProductionHome from "./app/ProductionHome.jsx";
import PublicPolicyVerificationPage from "./app/PublicPolicyVerificationPage.jsx";
import SsoLoginPage from "./app/SsoLoginPage.jsx";
import { useOperatingRecords } from "./app/useOperatingRecords.js";
import {
  SESSION_ROLE_STORAGE_KEY,
  clearSharedJourneyParams,
  hasMatchingShareContext,
  isExternalUrl,
  normalizeJourneyEntryUrl,
  resolveInitialNavigationState,
  resolveUrlSessionRole,
  sanitizeJourneyForRole,
} from "./app/journeyAccess.js";
import { resolveSessionName, resolveSessionProfile } from "./app/sessionConfig.js";

const SSO_SESSION_STORAGE_KEY = "underwriting-demo-sso-session";

function readSsoSession() {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(SSO_SESSION_STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

function readInitialLoginRole() {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  if (url.pathname !== "/login") return "";
  const requestedRole = url.searchParams.get("role") || "guest";
  return requestedRole === "guest" || requestedRole === "guest-internal" ? requestedRole : "";
}

export default function App() {
  const initialNavigationState = useMemo(() => resolveInitialNavigationState(), []);
  const initialSsoSession = useMemo(() => readSsoSession(), []);
  const initialLoginRole = useMemo(() => readInitialLoginRole(), []);
  const [currentPath, setCurrentPath] = useState(() => (typeof window !== "undefined" ? window.location.pathname : "/"));
  const [activeJourney, setActiveJourney] = useState(initialNavigationState.activeJourney);
  const [sessionRole, setSessionRole] = useState(initialSsoSession?.sessionRole || initialNavigationState.sessionRole);
  const [ssoSession, setSsoSession] = useState(initialSsoSession);
  const [showSsoLogin, setShowSsoLogin] = useState(Boolean(initialLoginRole));
  const [loginRole, setLoginRole] = useState(initialLoginRole || "internal");
  const allowSharedOfferJourney = useMemo(() => hasMatchingShareContext(activeJourney), [activeJourney]);
  const resolvedActiveJourney = useMemo(
    () => sanitizeJourneyForRole(activeJourney, sessionRole, { allowSharedOfferJourney }),
    [activeJourney, allowSharedOfferJourney, sessionRole],
  );
  const activeSessionProfile = useMemo(() => {
    const baseProfile = resolveSessionProfile(sessionRole);
    if (sessionRole !== "internal" || !ssoSession) return baseProfile;
    return {
      ...baseProfile,
      name: ssoSession.name || baseProfile.name,
      email: ssoSession.email || baseProfile.email,
      staffRole: ssoSession.staffRole || baseProfile.staffRole,
      branch: ssoSession.branch || baseProfile.branch,
    };
  }, [sessionRole, ssoSession]);
  const activeSessionName = resolveSessionName(sessionRole);
  const isAuthenticatedCustomerSession = sessionRole === "external" || sessionRole === "partner";
  const {
    operatingRecords,
    setActiveTransactionId,
    updateOperatingRecord,
    getActiveRecord,
  } = useOperatingRecords(activeSessionName);
  /*
    Tombol BACK peramban.

    Dulu handler ini hanya membaca `pathname`, sehingga parameter `journey` di URL
    diabaikan sepenuhnya — Back tidak pernah bisa keluar dari sebuah journey kembali ke
    halaman Produk. Sekarang `journey` ikut dibaca ulang setiap kali riwayat berpindah.
  */
  useEffect(() => {
    const win = typeof window !== "undefined" ? window : null;
    if (!win) return;
    const handlePopState = () => {
      setCurrentPath(win.location.pathname);
      setActiveJourney(new URL(win.location.href).searchParams.get("journey") || "");
    };
    win.addEventListener("popstate", handlePopState);
    return () => win.removeEventListener("popstate", handlePopState);
  }, []);

  /*
    Membuka tautan journey LANGSUNG (mis. dibagikan lewat chat) hanya menyisakan satu
    entri riwayat, jadi Back keluar dari situs / menutup tab — bukan kembali ke Produk
    seperti yang diharapkan. Di sini disisipkan satu entri "halaman Produk" di bawah
    entri journey supaya Back punya tujuan yang masuk akal.

    Hanya dijalankan saat benar-benar masuk dari luar (history.length === 1); kalau
    pemakai sampai ke sini lewat klik di dalam aplikasi, entri Produk-nya memang sudah ada.
  */
  useEffect(() => {
    const win = typeof window !== "undefined" ? window : null;
    if (!win || !initialNavigationState.activeJourney) return;
    if (win.history.length > 1) return;
    const journeyUrl = new URL(win.location.href);
    const productsUrl = new URL(win.location.href);
    productsUrl.searchParams.delete("journey");
    // view=products supaya Back mendarat langsung di DAFTAR PRODUK, bukan beranda.
    productsUrl.searchParams.set("view", "products");
    win.history.replaceState({}, "", `${productsUrl.pathname}${productsUrl.search}${productsUrl.hash}`);
    win.history.pushState({}, "", `${journeyUrl.pathname}${journeyUrl.search}${journeyUrl.hash}`);
  }, [initialNavigationState.activeJourney]);

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : null;
    if (!win) return;
    if (sessionRole) win.sessionStorage.setItem(SESSION_ROLE_STORAGE_KEY, sessionRole);
    else win.sessionStorage.removeItem(SESSION_ROLE_STORAGE_KEY);
  }, [sessionRole]);

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : null;
    if (!win) return;
    if (ssoSession) win.sessionStorage.setItem(SSO_SESSION_STORAGE_KEY, JSON.stringify(ssoSession));
    else win.sessionStorage.removeItem(SSO_SESSION_STORAGE_KEY);
  }, [ssoSession]);

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : null;
    if (!win) return;
    const url = new URL(win.location.href);
    if (resolvedActiveJourney) url.searchParams.set("journey", resolvedActiveJourney);
    else url.searchParams.delete("journey");
    const publicUrlSessionRole = resolveUrlSessionRole(sessionRole);
    if (publicUrlSessionRole) url.searchParams.set("role", publicUrlSessionRole);
    else url.searchParams.delete("role");
    win.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, [resolvedActiveJourney, sessionRole]);

  const handleOpenJourney = (target) => {
    if (isExternalUrl(target)) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }
    clearSharedJourneyParams();
    normalizeJourneyEntryUrl(target);
    const matchingRecord = operatingRecords.find((item) => item.journeyKey === target);
    if (matchingRecord) setActiveTransactionId(matchingRecord.id);
    /*
      PUSH entri riwayat baru saat masuk ke journey. Dulu tidak ada push sama sekali —
      efek penulis URL di bawah hanya memakai replaceState — sehingga halaman Produk tidak
      pernah tertinggal di riwayat dan Back tidak bisa kembali ke sana.

      HANYA saat target terisi: fungsi ini juga dipanggil dengan target kosong oleh tombol
      Beranda/Produk (lihat ProductionHome), dan itu bukan perpindahan yang perlu entri baru.
    */
    if (typeof window !== "undefined" && target) {
      const url = new URL(window.location.href);
      url.searchParams.set("journey", target);
      url.searchParams.delete("view");
      window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
    setActiveJourney(target);
  };

  /*
    Keluar dari journey menuju DAFTAR PRODUK.

    ProductionHome menentukan tampilan awalnya dari parameter `view` di URL, jadi tanpa
    `view=products` ia selalu terbuka di Beranda — itulah sebabnya menekan "Produk" saat
    sedang mengisi formulir malah mendarat di Beranda. Parameternya ditulis di sini,
    bukan diandalkan tersisa dari halaman sebelumnya.
  */
  const exitSharedJourneyToProducts = () => {
    clearSharedJourneyParams();
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("journey");
      url.searchParams.set("view", "products");
      window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
    setActiveJourney("");
  };
  const handleLogout = () => {
    clearSharedJourneyParams();
    setSsoSession(null);
    setSessionRole("guest");
    setActiveJourney("");
  };
  const openSsoLogin = (nextLoginRole = "guest") => {
    const resolvedLoginRole = nextLoginRole || "guest";
    setLoginRole(resolvedLoginRole);
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", `/login?role=${encodeURIComponent(resolvedLoginRole)}`);
      setCurrentPath("/login");
    }
    setShowSsoLogin(true);
  };
  const closeSsoLogin = () => {
    if (typeof window !== "undefined" && window.location.pathname === "/login") {
      window.history.pushState({}, "", "/");
      setCurrentPath("/");
    }
    setShowSsoLogin(false);
  };
  const externalAccountMenuItems = [
    {
      label: "Polis",
      primary: true,
      onClick: () => handleOpenJourney("self-care-portal"),
    },
  ];

  if (showSsoLogin) {
    return (
      <SsoLoginPage
        loginRole={loginRole}
        onBack={closeSsoLogin}
        onAuthenticated={(session) => {
          setSsoSession(session);
          setSessionRole(session.sessionRole);
          setActiveJourney(session.sessionRole === "internal" ? "internal-workspace" : "");
          if (typeof window !== "undefined" && window.location.pathname === "/login") {
            window.history.pushState({}, "", "/");
            setCurrentPath("/");
          }
          setShowSsoLogin(false);
        }}
      />
    );
  }

  if (currentPath.startsWith("/verify/")) {
    const token = decodeURIComponent(currentPath.replace(/^\/verify\//, "").split("/")[0] || "");
    return (
      <PublicPolicyVerificationPage
        token={token}
        onBack={() => {
          clearSharedJourneyParams();
          window.history.pushState({}, "", "/");
          setCurrentPath("/");
          setActiveJourney("");
        }}
      />
    );
  }

  return (
    <JourneyRouter
      resolvedActiveJourney={resolvedActiveJourney}
      sessionRole={sessionRole}
      activeSessionName={activeSessionName}
      activeSessionProfile={activeSessionProfile}
      isAuthenticatedCustomerSession={isAuthenticatedCustomerSession}
      onSelectRole={setSessionRole}
      operatingRecords={operatingRecords}
      updateOperatingRecord={updateOperatingRecord}
      getActiveRecord={getActiveRecord}
      setActiveTransactionId={setActiveTransactionId}
      setActiveJourney={setActiveJourney}
      exitSharedJourneyToProducts={exitSharedJourneyToProducts}
      externalAccountMenuItems={externalAccountMenuItems}
      onLogout={handleLogout}
      fallback={
        <ProductionHome
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onOpenJourney={handleOpenJourney}
          onSelectRole={setSessionRole}
          onGuestLogin={openSsoLogin}
        />
      }
    />
  );
}
