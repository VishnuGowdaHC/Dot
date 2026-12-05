import { useState, useEffect, useRef } from "react";
import { useTyping } from "../utils/messageContext";

/**
 * Renders the control shelf above the input pill.
 * Contains the token context bar, browser mode toggle, quick model switcher, and settings button.
 * Complies with ASD-STE100 rules.
 */
export default function ControlShelf({
  tokenUsage,
  browserHeadless = true,
  onToggleBrowser,
  activeModel = "Gemma 4B",
  isCloudModel = false,
  wsConnected = true,
  onOpenSettings,
  onModelSwitched,
  showQuickActions = false,
  onToggleQuickActions,
  hopTelemetry,
}) {
  const { typingLength } = useTyping();
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [cloudProfiles, setCloudProfiles] = useState([]);
  const menuRef = useRef(null);

  const totalTokens = tokenUsage?.total_tokens ?? 924;
  const contextLimit = tokenUsage?.context_limit ?? 8192;
  const typingDelta = typingLength > 0 ? Math.max(1, Math.ceil(typingLength / 3.6)) : 0;

  useEffect(() => {
    if (!modelMenuOpen) return;
    fetch("http://localhost:3000/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.cloud_profiles)) {
          setCloudProfiles(d.cloud_profiles);
        }
      })
      .catch(() => {});

    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setModelMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onOutside);
    return () => window.removeEventListener("mousedown", onOutside);
  }, [modelMenuOpen]);

  const switchLocalTier = async (tier) => {
    setModelMenuOpen(false);
    try {
      await fetch("http://localhost:3000/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backend: "cuda", selected_tier: tier }),
      });
      onModelSwitched?.(`${tier} Local`, false);
    } catch (err) {
      console.warn("Switch tier warning:", err);
    }
  };

  const switchCloudProfile = async (prof) => {
    setModelMenuOpen(false);
    try {
      const r = await fetch("http://localhost:3000/api/cloud/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: prof.id }),
      });
      if (r.ok) {
        onModelSwitched?.(prof.model || prof.label, true);
      }
    } catch (err) {
      console.warn("Switch cloud profile warning:", err);
    }
  };

  return (
    <div className="relative flex items-center justify-between gap-1.5 font-mono select-none">
      {/* Token Context Bar */}
      <div className="flex-1 h-7 px-2.5 bg-[#202024] border border-white/8 rounded-xl flex items-center justify-between text-xs min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-zinc-400 text-[9.5px] shrink-0 font-sans">Context:</span>
          <span className="text-white font-semibold text-[9.5px] truncate font-mono">
            <span>{totalTokens.toLocaleString()}</span>
            <span className="text-zinc-500 font-normal"> / {contextLimit.toLocaleString()}</span>
          </span>
          {typingDelta > 0 && (
            <span className="text-[8.5px] bg-[#FF5A5F]/20 text-[#FF5A5F] border border-[#FF5A5F]/30 px-1 rounded animate-pulse font-mono">
              +{typingDelta}
            </span>
          )}
        </div>
        {hopTelemetry?.hop && (
          <span
            className="text-[8.5px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded font-mono ml-auto shrink-0"
            title={`Hop ${hopTelemetry.hop}: ${hopTelemetry.duration_ms}ms (${hopTelemetry.tokens_per_sec} t/s)`}
          >
            H{hopTelemetry.hop} • {hopTelemetry.tokens_per_sec} t/s
          </span>
        )}
      </div>

      {/* Browser Mode Quick Toggle */}
      <button
        type="button"
        onClick={onToggleBrowser}
        className={`h-7 px-2 rounded-xl border text-[9px] font-mono font-medium transition-all cursor-pointer shrink-0 ${
          browserHeadless
            ? "bg-[#202024] border-white/8 text-zinc-400 hover:text-zinc-200"
            : "bg-[#FF5A5F]/15 border-[#FF5A5F]/35 text-[#FF5A5F]"
        }`}
        title={browserHeadless ? "Browser: Headless (click for visible GUI)" : "Browser: Visible GUI (click for Headless)"}
      >
        {browserHeadless ? "HL" : "GUI"}
      </button>

      {/* Active Model Pill + Quick Switch Popover */}
      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={() => setModelMenuOpen(!modelMenuOpen)}
          className="h-7 px-2.5 bg-[#202024] border border-white/8 rounded-xl flex items-center gap-1.5 text-[9px] font-sans text-zinc-300 hover:text-white hover:border-white/20 transition-all cursor-pointer shrink-0"
          title={wsConnected ? "Click to quick-switch model or API profile" : "Backend offline. Reconnecting..."}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              wsConnected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
            }`}
          />
          <span className="truncate max-w-[100px] font-medium">{activeModel}</span>
        </button>

        {modelMenuOpen && (
          <div className="absolute bottom-full right-0 mb-1.5 w-48 p-1.5 bg-[#141418] border border-zinc-700/90 rounded-xl shadow-2xl z-50 text-[11px] font-sans space-y-1">
            <div className="px-2 py-0.5 text-[9.5px] font-mono uppercase text-zinc-500">Local Engine</div>
            {["2B", "4B"].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => switchLocalTier(tier)}
                className={`w-full text-left px-2 py-1 rounded-lg hover:bg-zinc-800 cursor-pointer flex items-center justify-between ${
                  !isCloudModel && activeModel.startsWith(tier) ? "text-white font-semibold bg-zinc-800/70" : "text-zinc-300"
                }`}
              >
                <span>Gemma {tier} Local</span>
                {!isCloudModel && activeModel.startsWith(tier) && <span className="text-emerald-400">●</span>}
              </button>
            ))}

            {cloudProfiles.length > 0 && (
              <>
                <div className="px-2 pt-1 text-[9.5px] font-mono uppercase text-zinc-500 border-t border-zinc-800">
                  Saved API Keys
                </div>
                {cloudProfiles.map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => switchCloudProfile(prof)}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer truncate"
                  >
                    {prof.label} ({prof.provider})
                  </button>
                ))}
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setModelMenuOpen(false);
                onOpenSettings();
              }}
              className="w-full text-left px-2 py-1 mt-1 border-t border-zinc-800 text-[#FF5A5F] hover:bg-zinc-800 rounded-lg cursor-pointer font-medium"
            >
              Open Full Settings...
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions Toggle */}
      {onToggleQuickActions && (
        <button
          type="button"
          onClick={onToggleQuickActions}
          className={`w-7 h-7 rounded-xl border flex items-center justify-center text-[11px] font-mono transition-all cursor-pointer shrink-0 ${
            showQuickActions
              ? "bg-[#FF5A5F]/20 border-[#FF5A5F]/50 text-[#FF5A5F]"
              : "bg-[#202024] border-white/8 text-zinc-400 hover:text-white hover:bg-white/10"
          }`}
          title="Quick Actions"
        >
          ?
        </button>
      )}

      {/* 3-Dots Settings Button */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="w-7 h-7 rounded-xl bg-[#202024] border border-white/8 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer shrink-0"
        title="Settings (Model, Cloud, MCP, Browser)"
      >
        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
    </div>
  );
}
