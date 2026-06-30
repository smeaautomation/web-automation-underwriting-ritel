import { UserCog, Wand2 } from "lucide-react";

function joinClasses() {
  return Array.from(arguments).filter(Boolean).join(" ");
}

export function ToolbarIconButton({
  title,
  onClick,
  disabled = false,
  className = "",
  children = null,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={joinClasses(
        "grid h-10 w-10 place-items-center rounded-[10px] border border-[#D5DDE6] bg-white text-[#0A4D82] hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400",
        className,
      )}
    >
      {children || <Wand2 className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}

export function ToolbarRoleMenu({
  title,
  open,
  onToggle,
  disabled = false,
  options,
  selectedKey,
  onSelect,
  className = "",
  menuClassName = "",
  icon = null,
}) {
  return (
    <div className={joinClasses("relative", className)}>
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        title={title}
        aria-label={title}
        aria-expanded={open}
        aria-haspopup="menu"
        className="grid h-10 w-10 place-items-center rounded-[10px] border border-[#D5DDE6] bg-white text-[#0A4D82] hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        {icon || <UserCog className="h-4 w-4" aria-hidden="true" />}
      </button>
      {open ? (
        <div className={joinClasses("absolute right-0 top-12 z-30 w-36 overflow-hidden rounded-[10px] border border-[#D5DDE6] bg-white py-1 shadow-xl", menuClassName)}>
          {options.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitemradio"
              aria-checked={selectedKey === item.key}
              onClick={() => onSelect(item.key)}
              className={joinClasses(
                "flex h-10 w-full items-center px-3 text-left text-sm font-medium hover:bg-slate-50",
                selectedKey === item.key ? "bg-[#F8FBFE] text-[#0A4D82]" : "text-slate-700",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
