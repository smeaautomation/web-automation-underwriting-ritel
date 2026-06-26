import { LogIn } from "lucide-react";

export default function LoginMenu({
  sessionRole,
  sessionName,
  onGuestLogin,
  onOpenJourney,
  onBeforeOpen = () => {},
}) {
  const isGuestSession = sessionRole === "guest";
  const destination = sessionRole === "internal" ? "internal-workspace" : "self-care-portal";

  if (isGuestSession) {
    return (
      <div className="production-account">
        <button
          type="button"
          className="production-login"
          onClick={() => {
            onBeforeOpen();
            onGuestLogin();
          }}
        >
          <LogIn size={17} strokeWidth={2.25} aria-hidden="true" />
          <span>Masuk</span>
        </button>
      </div>
    );
  }

  return (
    <div className="production-account">
      <button
        type="button"
        className="production-profile"
        onClick={() => {
          onBeforeOpen();
          onOpenJourney?.(destination);
        }}
      >
        <span className="production-profile__badge">ID</span>
        <span>{sessionName}</span>
      </button>
    </div>
  );
}
