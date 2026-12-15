import React, { useEffect, useState, useRef, useCallback } from "react";
import { FaChevronDown, FaSearch, FaPlus } from "react-icons/fa";

export function SearchSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "Type or select...",
  required = false,
  isLight,
  allowCreate = false,
  onCreateOption,
  createLabel,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const [creating, setCreating] = useState(false);

  const ref = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const selectedLabel =
    options.find((o) => String(o.value) === String(value))?.label || "";

  const filtered = query.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  const canCreate =
    allowCreate &&
    query.trim() !== "" &&
    !filtered.some((o) => o.label.toLowerCase() === query.trim().toLowerCase());

  const clearOffset = !required ? 1 : 0;
  const rowCount = clearOffset + filtered.length + (canCreate ? 1 : 0);

  // ── outside click ──────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setHighlightIdx(-1);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── focus search input when opened ─────────────────────
  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
    if (!open) {
      setQuery("");
      setHighlightIdx(-1);
    }
  }, [open]);

  // ── scroll highlighted row into view ───────────────────
  useEffect(() => {
    if (!listRef.current || highlightIdx < 0) return;
    const el = listRef.current.querySelector(`[data-idx="${highlightIdx}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [highlightIdx]);

  const handleSelect = (opt) => {
    onChange(opt.value, opt);
    setQuery("");
    setOpen(false);
    setHighlightIdx(-1);
  };

  const handleCreate = useCallback(async () => {
    if (!onCreateOption || creating) return;
    setCreating(true);
    try {
      const newOpt = await onCreateOption(query.trim());
      if (newOpt) onChange(newOpt.value, newOpt);
    } finally {
      setCreating(false);
      setOpen(false);
      setQuery("");
      setHighlightIdx(-1);
    }
  }, [onCreateOption, query, onChange, creating]);

  // ── keyboard handler (on search input) ─────────────────
  const handleKeyDown = (e) => {
    if (!open) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightIdx((prev) => (prev + 1) % rowCount);
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightIdx((prev) => (prev - 1 + rowCount) % rowCount);
        break;
      case "Enter":
        e.preventDefault();
        if (highlightIdx < 0) break;
        if (!required && highlightIdx === 0) {
          handleSelect({ value: "", label: "" });
          break;
        }
        if (canCreate && highlightIdx === clearOffset + filtered.length) {
          handleCreate();
          break;
        }
        const optIdx = highlightIdx - clearOffset;
        if (optIdx >= 0 && optIdx < filtered.length)
          handleSelect(filtered[optIdx]);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  // ── theme ───────────────────────────────────────────────
  const borderColor = isLight ? "#cbd5e1" : "#2d3e5f";
  const bg = isLight ? "#fff" : "#0a0f14";
  const textColor = isLight ? "#0f172a" : "#f1f5f9";
  const mutedColor = isLight ? "#94a3b8" : "#64748b";
  const dropBg = isLight ? "#fff" : "#0f1419";
  const hoverBg = isLight ? "#f0f9ff" : "#1e2d3d";
  const activeBg = isLight ? "#e0f2fe" : "#1e3a5f";
  const labelColor = isLight ? "#475569" : "#94a3b8";
  const createRowBg = isLight ? "#f0fdf4" : "#052e16";
  const createColor = isLight ? "#16a34a" : "#4ade80";

  const isHL = (rowIdx) => highlightIdx === rowIdx;

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {label && (
        <label
          style={{
            display: "block",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: labelColor,
            marginBottom: 5,
          }}
        >
          {label}
          {required && (
            <span style={{ color: "#ef4444", marginLeft: 3 }}>*</span>
          )}
        </label>
      )}

      {/* Trigger */}
      <div
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        tabIndex={0}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setHighlightIdx(0);
          }
        }}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          border: `1.5px solid ${open ? (isLight ? "#38bdf8" : "#3b82f6") : borderColor}`,
          borderRadius: 8,
          background: bg,
          cursor: "pointer",
          minHeight: 38,
          boxShadow: open
            ? `0 0 0 3px ${isLight ? "rgba(56,189,248,0.15)" : "rgba(59,130,246,0.15)"}`
            : "none",
          transition: "border-color 0.15s, box-shadow 0.15s",
          outline: "none",
        }}
      >
        <span
          style={{
            fontSize: 13,
            color: selectedLabel ? textColor : mutedColor,
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {selectedLabel || placeholder}
        </span>
        <FaChevronDown
          size={10}
          style={{
            color: mutedColor,
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.2s",
          }}
        />
      </div>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 9999,
            background: dropBg,
            border: `1.5px solid ${isLight ? "#bae6fd" : "#1e3a5f"}`,
            borderRadius: 8,
            boxShadow: isLight
              ? "0 8px 24px rgba(0,0,0,0.12)"
              : "0 8px 24px rgba(0,0,0,0.5)",
            maxHeight: 260,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Search */}
          <div
            style={{
              padding: "8px 10px",
              borderBottom: `1px solid ${isLight ? "#e2e8f0" : "#1e2d3d"}`,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: isLight ? "#f8fafc" : "#0a0f14",
                borderRadius: 6,
                padding: "5px 8px",
              }}
            >
              <FaSearch
                size={10}
                style={{ color: mutedColor, flexShrink: 0 }}
              />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightIdx(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search..."
                onClick={(e) => e.stopPropagation()}
                style={{
                  border: "none",
                  background: "transparent",
                  outline: "none",
                  fontSize: 12,
                  color: textColor,
                  width: "100%",
                }}
              />
            </div>
          </div>

          {/* List */}
          <div ref={listRef} style={{ overflowY: "auto", flex: 1 }}>
            {!required && (
              <div
                data-idx={0}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect({ value: "", label: "" });
                }}
                onMouseEnter={() => setHighlightIdx(0)}
                style={{
                  padding: "8px 12px",
                  fontSize: 12,
                  color: mutedColor,
                  cursor: "pointer",
                  fontStyle: "italic",
                  background: isHL(0) ? hoverBg : "transparent",
                }}
              >
                — Clear —
              </div>
            )}

            {filtered.length === 0 && !canCreate && (
              <div
                style={{
                  padding: "10px 12px",
                  fontSize: 12,
                  color: mutedColor,
                  textAlign: "center",
                }}
              >
                No results
              </div>
            )}

            {filtered.map((opt, i) => {
              const rowIdx = clearOffset + i;
              const isSel = String(opt.value) === String(value);
              return (
                <div
                  key={i}
                  data-idx={rowIdx}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(opt);
                  }}
                  onMouseEnter={() => setHighlightIdx(rowIdx)}
                  style={{
                    padding: "8px 12px",
                    fontSize: 13,
                    cursor: "pointer",
                    background: isHL(rowIdx)
                      ? hoverBg
                      : isSel
                        ? activeBg
                        : "transparent",
                    color: isSel
                      ? isLight
                        ? "#0369a1"
                        : "#38bdf8"
                      : textColor,
                    fontWeight: isSel ? 600 : 400,
                    borderLeft: isSel
                      ? `3px solid ${isLight ? "#0284c7" : "#3b82f6"}`
                      : "3px solid transparent",
                  }}
                >
                  {opt.label}
                </div>
              );
            })}

            {/* Create row */}
            {canCreate && (
              <div
                data-idx={clearOffset + filtered.length}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleCreate();
                }}
                onMouseEnter={() =>
                  setHighlightIdx(clearOffset + filtered.length)
                }
                style={{
                  padding: "8px 12px",
                  fontSize: 13,
                  cursor: creating ? "wait" : "pointer",
                  background: isHL(clearOffset + filtered.length)
                    ? isLight
                      ? "#dcfce7"
                      : "#14532d"
                    : createRowBg,
                  color: createColor,
                  fontWeight: 600,
                  borderTop: `1px solid ${isLight ? "#bbf7d0" : "#166534"}`,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {creating ? (
                  <span style={{ opacity: 0.7 }}>Saving…</span>
                ) : (
                  <>
                    <FaPlus size={10} />
                    {createLabel ? `${createLabel}: ` : "Add "}
                    <strong>{query.trim()}</strong>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
