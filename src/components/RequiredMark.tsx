/** Visual asterisk for a required field label — pairs with an sr-only cue for screen readers. */
export function RequiredMark() {
  return (
    <span className="text-red-500">
      {" "}
      *<span className="sr-only"> (requerido)</span>
    </span>
  );
}
