import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Eye, EyeOff, Home, KeyRound, LogIn, Mail, Package, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useState } from "react";
import { PRODUCTION_ASSETS } from "./productionAssets.js";
import { SESSION_OPTIONS } from "./sessionConfig.js";

function resolveLoginRoleLabel(roleKey) {
  return SESSION_OPTIONS.find((item) => item.key === roleKey)?.label || "Tanpa Login Eks";
}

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

export default function SsoLoginPage({ loginRole = "internal", onAuthenticated, onBack }) {
  const [email, setEmail] = useState("");
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [crmid, setCrmid] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const emailReady = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const crmidReady = crmid.trim().length > 0;
  const passwordReady = password.trim().length >= 6;
  const isGuestExternalLogin = loginRole === "guest";
  const isGuestInternalLogin = loginRole === "guest-internal";
  const selectedRoleLabel = resolveLoginRoleLabel(loginRole);

  function handleSelectRole(roleKey) {
    setRoleMenuOpen(false);
    if (roleKey === loginRole) return;
    if (typeof window !== "undefined") {
      const nextPath = roleKey === "guest" || roleKey === "guest-internal" ? "/login" : "/";
      window.location.href = `${nextPath}?role=${encodeURIComponent(roleKey)}`;
    }
  }

  function handleExternalLogin(event) {
    event.preventDefault();
    if (!emailReady) {
      setError("Masukkan email yang valid.");
      return;
    }
    if (!captchaChecked) {
      setError("Centang verifikasi keamanan terlebih dahulu.");
      return;
    }
    setError("");
    setOtpSent(true);
  }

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

  if (isGuestExternalLogin) {
    return (
      <main className="sso-login-page sso-login-page--centered">
        <header className="production-home-nav production-home-nav--products sso-login-product-header" aria-label="Header login">
          <div className="production-home-nav__brand">
            <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
            <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
          </div>
          <nav className="production-home-nav__center" aria-label="Navigasi utama">
            <button type="button" onClick={onBack}>
              <Home size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>Beranda</span>
            </button>
            <button type="button" className="is-active" onClick={onBack}>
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
                  {SESSION_OPTIONS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="menuitemradio"
                      aria-checked={item.key === loginRole}
                      onClick={() => handleSelectRole(item.key)}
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
            <button type="button" className="production-home-login" onClick={() => document.getElementById("sso-email")?.focus()}>
              <LogIn size={18} strokeWidth={2.4} aria-hidden="true" />
              <span>Masuk</span>
            </button>
          </div>
        </header>
        <section className="sso-login-shell" aria-label="Login OTP">
          <div className="sso-login-visual" aria-hidden="true">
            <img src={PRODUCTION_ASSETS.loginHero} alt="" className="sso-login-visual__image" />
            <div className="sso-login-visual__shade" />
            <div className="sso-login-visual__copy">
              <span>Portal Digital Jasindo</span>
              <h1>Perlindungan Aman, Akses Cepat</h1>
              <p>Masuk untuk mengelola polis, klaim, dan layanan asuransi Anda kapan pun, di mana pun.</p>
            </div>
          </div>
          <div className="sso-login-panel">
            <img src={PRODUCTION_ASSETS.jasindoPositive} alt="Asuransi Jasindo" className="sso-login-panel__logo" />
            <div className="sso-login-panel__intro">
              <div>
                <span>AKSES NASABAH</span>
                <h1>Masuk ke Akun Anda</h1>
                <p>Masukkan email terdaftar, lalu kami kirimkan kode OTP untuk membantu Anda mengakses polis dengan aman.</p>
              </div>
            </div>

            <form className="sso-login-form" onSubmit={handleExternalLogin}>
              <label className="sso-login-field">
                <span>Email</span>
                <div className="sso-login-input">
                  <Mail size={22} strokeWidth={2.4} aria-hidden="true" />
                  <input
                    id="sso-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                      setOtpSent(false);
                    }}
                    placeholder="Masukkan email"
                    autoComplete="email"
                  />
                </div>
              </label>

              <button
                type="button"
                className={`sso-login-captcha ${captchaChecked ? "is-checked" : ""}`}
                onClick={() => {
                  setCaptchaChecked((current) => !current);
                  setError("");
                }}
                aria-pressed={captchaChecked}
              >
                <span className="sso-login-captcha__box">
                  {captchaChecked ? <CheckCircle2 size={18} strokeWidth={2.4} aria-hidden="true" /> : null}
                </span>
                <span className="sso-login-captcha__text">Saya bukan robot</span>
                <span className="sso-login-captcha__badge">
                  <ShieldCheck size={18} strokeWidth={2.4} aria-hidden="true" />
                  reCAPTCHA
                </span>
              </button>

              {error ? <div className="sso-login-error">{error}</div> : null}
              {otpSent ? <div className="sso-login-success">OTP sudah dikirim ke {email.trim()}.</div> : null}

              <button type="submit" className="sso-login-primary" disabled={!emailReady || !captchaChecked}>
                <span>Kirim OTP</span>
                <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  if (isGuestInternalLogin) {
    return (
      <main className="sso-login-page sso-login-page--centered sso-login-page--internal">
        <header className="production-home-nav production-home-nav--products sso-login-product-header" aria-label="Header login">
          <div className="production-home-nav__brand">
            <img src={PRODUCTION_ASSETS.danantara} alt="Danantara Indonesia" />
            <img src={PRODUCTION_ASSETS.jasindoWhite} alt="Asuransi Jasindo" />
          </div>
          <nav className="production-home-nav__center" aria-label="Navigasi utama">
            <button type="button" onClick={onBack}>
              <Home size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>Beranda</span>
            </button>
            <button type="button" className="is-active" onClick={onBack}>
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
                  {SESSION_OPTIONS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="menuitemradio"
                      aria-checked={item.key === loginRole}
                      onClick={() => handleSelectRole(item.key)}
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
            <button type="button" className="production-home-login" onClick={() => document.getElementById("sso-crmid")?.focus()}>
              <LogIn size={18} strokeWidth={2.4} aria-hidden="true" />
              <span>Masuk</span>
            </button>
          </div>
        </header>
        <section className="sso-login-internal-shell" aria-label="Login internal">
          <div className="sso-login-internal-panel">
            <img src={PRODUCTION_ASSETS.jasindoPositive} alt="Asuransi Jasindo" className="sso-login-internal-logo" />
            <div className="sso-login-internal-copy">
              <h1>Masuk ke akun Anda</h1>
              <p>Gunakan CRMID dan password untuk melanjutkan.</p>
            </div>

            <form className="sso-login-internal-form" onSubmit={handleLogin}>
              <label className="sso-login-field sso-login-internal-field">
                <span>CRMID</span>
                <div className="sso-login-input sso-login-internal-input">
                  <UserRound size={22} strokeWidth={2.1} aria-hidden="true" />
                  <input
                    id="sso-crmid"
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

              <label className="sso-login-field sso-login-internal-field">
                <span>Password</span>
                <div className="sso-login-input sso-login-internal-input">
                  <KeyRound size={22} strokeWidth={2.1} aria-hidden="true" />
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
                    className="sso-login-internal-password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? <EyeOff size={22} strokeWidth={2.4} aria-hidden="true" /> : <Eye size={22} strokeWidth={2.4} aria-hidden="true" />}
                  </button>
                </div>
              </label>

              {error ? <div className="sso-login-error sso-login-internal-error">{error}</div> : null}

              <button type="submit" className="sso-login-primary sso-login-internal-primary" disabled={!crmidReady || !passwordReady}>
                <span>Masuk</span>
                <ArrowRight size={22} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </form>

            <button type="button" className="sso-login-internal-back" onClick={onBack}>
              <ArrowLeft size={20} strokeWidth={2.4} aria-hidden="true" />
              <span>Kembali ke beranda</span>
            </button>

            <footer className="sso-login-internal-footer">
              <ShieldCheck size={18} strokeWidth={2.25} aria-hidden="true" />
              <span>Login aman Asuransi Jasindo</span>
            </footer>
          </div>
        </section>
      </main>
    );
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
