/** The dimmed backdrop behind a panel or dialog. A click closes it; keyboard users press Escape. */
export default function Overlay({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      className="overlay"
      aria-hidden="true"
      tabIndex={-1}
      onClick={onClose}
    />
  );
}
