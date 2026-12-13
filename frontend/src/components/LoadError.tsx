export default function LoadError({ what }: { what: string }) {
  return (
    <p className="form-error" role="alert">
      Could not load {what}. Check that the app is running, then reload the
      page.
    </p>
  );
}
