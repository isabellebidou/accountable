/** A small alert label, such as "Late" or "Needs contact". */
export default function Tag({ children }: { children: string }) {
  return <span className="tag alert">{children}</span>;
}
