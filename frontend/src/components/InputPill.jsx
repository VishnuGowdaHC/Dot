import { useState, useRef, useEffect } from "react";
import { useTyping } from "../utils/messageContext";

/**
 * Renders the primary user input pill with multiline, history recall, and stop controls.
 * Complies with ASD-STE100 rules.
 */
export default function InputPill({
  onSend,
  onCancel,
  isRunning = false,
  voiceStatus = "idle",
  disabled = false,
  inputRef,
  placeholder,
  promptHistory = [],
}) {
  const [value, setValue] = useState("");
  const [historyIdx, setHistoryIdx] = useState(-1);
  const localRef = useRef(null);
  const activeRef = inputRef || localRef;
  const { setTypingLength } = useTyping();
  const isRecording = voiceStatus === "recording";

  useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 88)}px`;
  }, [value, activeRef]);

  const handleChange = (e) => {
    const next = e.target.value;
    setValue(next);
    setHistoryIdx(-1);
    setTypingLength(next.trim().length);
  };

  const submitPrompt = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isRecording) return;
    setValue("");
    setHistoryIdx(-1);
    setTypingLength(0);
    onSend(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt();
    } else if (e.key === "ArrowUp" && !value.includes("\n") && promptHistory.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(historyIdx + 1, promptHistory.length - 1);
      setHistoryIdx(nextIdx);
      const nextVal = promptHistory[nextIdx] || "";
      setValue(nextVal);
      setTypingLength(nextVal.length);
    } else if (e.key === "ArrowDown" && historyIdx >= 0) {
      e.preventDefault();
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      const nextVal = nextIdx >= 0 ? promptHistory[nextIdx] || "" : "";
      setValue(nextVal);
      setTypingLength(nextVal.length);
    }
  };

  return (
    <div
      id="input-pill"
      className="min-h-12 py-1.5 rounded-[24px] bg-[#202024] border border-white/8 flex items-center px-3.5 gap-2.5 transition-all duration-200 focus-within:border-[#FF5A5F]/60 select-none"
    >
      <textarea
        ref={activeRef}
        rows={1}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={
          isRecording
            ? "Listening to voice input..."
            : placeholder || "Ask or command Dot... (Hold Alt for voice)"
        }
        disabled={disabled || isRecording}
        className="min-w-0 flex-1 bg-transparent text-[13px] text-white placeholder-zinc-500 outline-none font-sans resize-none leading-snug max-h-[88px] overflow-y-auto"
        autoComplete="off"
      />

      <div className="flex items-center shrink-0">
        {isRunning ? (
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-full bg-[#FF5A5F] hover:bg-[#FF454A] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(255,90,95,0.45)] shrink-0"
            title="Stop (Esc)"
          >
            <span className="w-2.5 h-2.5 rounded-[2px] bg-white" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submitPrompt}
            disabled={disabled || !value.trim()}
            className={`w-7 h-7 rounded-full bg-[#FF5A5F] hover:bg-[#FF454A] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(255,90,95,0.35)] shrink-0 ${
              disabled || !value.trim() ? "opacity-50 cursor-not-allowed" : ""
            }`}
            title="Send (Enter)"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
