interface EvidenceHighlightedTextProps {
  text: string;
  quote?: string;
}

/** Highlights an exact case-insensitive evidence substring when present. */
export function EvidenceHighlightedText({ text, quote }: EvidenceHighlightedTextProps) {
  if (!quote) return <>{text}</>;
  const trimmed = quote.trim();
  if (trimmed.length < 6) return <>{text}</>;

  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-amber-200/80 px-0.5 text-slate-950">
        {text.slice(idx, idx + trimmed.length)}
      </mark>
      {text.slice(idx + trimmed.length)}
    </>
  );
}
