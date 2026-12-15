import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useSearch } from "../api/hooks";

const GROUPS = [
  { key: "organizations", label: "Organizations" },
  { key: "contacts", label: "Contacts" },
  { key: "deals", label: "Deals" },
] as const;

interface Option {
  to: string;
  name: string;
}

/** A search box that finds organizations, contacts and deals by part of a name. */
export default function SearchBox() {
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { data } = useSearch(text);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const groups = GROUPS.map((g) => ({
    ...g,
    options: (data?.[g.key] ?? []).map((hit): Option => ({
      to: `/${g.key}/${hit.id}`,
      name: hit.name,
    })),
  })).filter((g) => g.options.length > 0);
  const options = groups.flatMap((g) => g.options);
  const showing = open && text.trim() !== "" && data !== undefined;

  function choose(option: Option) {
    setOpen(false);
    setText("");
    navigate(option.to);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + options.length) % (options.length || 1));
    } else if (e.key === "Enter" && showing && options[active]) {
      e.preventDefault();
      choose(options[active]);
    }
  }

  return (
    <div className="search" ref={box}>
      <Search size={16} aria-hidden="true" />
      <input
        className="input"
        type="search"
        role="combobox"
        aria-label="Search"
        aria-expanded={showing}
        aria-controls="search-results"
        aria-activedescendant={showing ? `search-option-${active}` : undefined}
        placeholder="Search organizations, contacts and deals"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {showing && (
        <div
          className="search-results panel"
          id="search-results"
          role="listbox"
        >
          {options.length === 0 && (
            <p className="muted">No matches. Try another part of the name.</p>
          )}
          {groups.map((g) => (
            <div role="group" aria-label={g.label} key={g.key}>
              <h2>{g.label}</h2>
              {g.options.map((o) => {
                const index = options.indexOf(o);
                return (
                  <div
                    key={o.to}
                    id={`search-option-${index}`}
                    role="option"
                    aria-selected={index === active}
                    className={index === active ? "active" : undefined}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(o)}
                    tabIndex={-1}
                    onKeyDown={(e) => e.key === "Enter" && choose(o)}
                  >
                    {o.name}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
