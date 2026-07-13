import { ArrowLeft, ArrowRight, Eye, EyeOff, Home, KeyRound, Package, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { PRODUCTION_ASSETS } from "./productionAssets.js";

const DUMMY_INTERNAL_USERS = [
  { crmid: "taqwim", name: "Taqwim", staffRole: "Maker", branch: "RO Jakarta", email: "taqwim@asuransijasindo.co.id", password: "taqwim123" },
  { crmid: "resdy", name: "Resdy", staffRole: "Checker", branch: "Head Office - Graha Jasindo", email: "resdy@asuransijasindo.co.id", password: "resdy123" },
  { crmid: "ridho", name: "Ridho Priutomo", staffRole: "Approver", branch: "Head Office - Graha Jasindo", email: "ridho02789@asuransijasindo.co.id", password: "ridho123" },
];

function findDummyInternalUser(crmid, password) {
  const normalizedCrmid = String(crmid || "").trim().toLowerCase();
  const normalizedPassword = String(password || "").trim();
  return DUMMY_INTERNAL_USERS.find((user) => user.crmid === normalizedCrmid && user.password === normalizedPassword);
}

export default function SsoLoginPage({ onAuthenticated, onBack }) {
  const [crmid, setCrmid] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const crmidReady = crmid.trim().length > 0;
  const passwordReady = password.trim().length >= 6;

  function handleLogin(event) {
    event.preventDefault();
    if (!crmidReady) {
      setError("Masukkan CRMID.");
      return;
    }
    if (!passwordReady) {
      setError("Masukkan password minimal 6 karakter.");
      return;
    }
    const dummyUser = findDummyInternalUser(crmid, password);
    if (!dummyUser) {
      setError("CRMID atau password tidak sesuai.");
      return;
    }
    onAuthenticated({ crmid: dummyUser.crmid, email: dummyUser.email, name: dummyUser.name, staffRole: dummyUser.staffRole, branch: dummyUser.branch, sessionRole: "internal" });
  }

  return (
    <main className="sso-login-page">
      <header className="sso-login-header">
        <div className="sso-login-header__brand">
          <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
          <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
        </div>
        <nav className="sso-login-nav" aria-label="Navigasi login">
          <button type="button" onClick={onBack}>
            <Home size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Beranda</span>
          </button>
          <button type="button" onClick={onBack}>
            <Package size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Produk</span>
          </button>
        </nav>
        <span className="sso-login-header__label">Portal Jasindo</span>
      </header>
      <section className="sso-login-shell" aria-label="Login SSO">
        <div className="sso-login-panel">
          <img src={PRODUCTION_ASSETS.jasindoPositive} alt="Asuransi Jasindo" className="sso-login-panel__logo" />
          <div className="sso-login-panel__intro">
            <div>
              <h1>Masuk ke akun Anda</h1>
              <p>Gunakan CRMID dan password untuk melanjutkan.</p>
            </div>
          </div>

          <form className="sso-login-form" onSubmit={handleLogin}>
            <label className="sso-login-field">
              <span>CRMID</span>
              <div className="sso-login-input">
                <UserRound size={18} strokeWidth={2.15} aria-hidden="true" />
                <input
                  type="text"
                  value={crmid}
                  onChange={(event) => {
                    setCrmid(event.target.value);
                    setError("");
                  }}
                  placeholder="Masukkan CRMID"
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="sso-login-field">
              <span>Password</span>
              <div className="sso-login-input">
                <KeyRound size={18} strokeWidth={2.15} aria-hidden="true" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="sso-login-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={2.15} aria-hidden="true" /> : <Eye size={18} strokeWidth={2.15} aria-hidden="true" />}
                </button>
              </div>
            </label>

            {error ? <div className="sso-login-error">{error}</div> : null}

            <button type="submit" className="sso-login-primary" disabled={!crmidReady || !passwordReady}>
              <span>Masuk</span>
              <ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" />
            </button>
            <button type="button" className="sso-login-back" onClick={onBack}>
              <ArrowLeft size={16} strokeWidth={2.3} aria-hidden="true" />
              <span>Kembali ke beranda</span>
            </button>
          </form>
          <footer className="sso-login-panel__footer">
            <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Login aman Asuransi Jasindo</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
