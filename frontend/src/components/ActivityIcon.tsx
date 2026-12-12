import { ArrowRight, FileText, Mail, Phone } from "lucide-react";
import type { ActivityType } from "../types";

const ICONS = {
  note: { icon: FileText, cls: "t-note", label: "Note" },
  call: { icon: Phone, cls: "t-call", label: "Call" },
  email: { icon: Mail, cls: "t-mail", label: "Email" },
  stage_change: { icon: ArrowRight, cls: "t-move", label: "Stage change" },
} as const;

export const typeLabel = (t: ActivityType) => ICONS[t].label;

export default function ActivityIcon({ type }: { type: ActivityType }) {
  const { icon: Icon, cls, label } = ICONS[type];
  return (
    <span className={`ac-i ${cls}`} title={label}>
      <Icon size={16} />
    </span>
  );
}
