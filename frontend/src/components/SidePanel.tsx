import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import Overlay from "./Overlay";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function SidePanel({ title, onClose, children }: Props) {
  const panel = useRef<HTMLElement>(null);

  // A form marks the field to start in with data-initial-focus.
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <Overlay onClose={onClose} />
      <section
        ref={panel}
        className="side-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <button
          className="icon-btn"
          style={{ float: "right" }}
          onClick={onClose}
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </>
  );
}
