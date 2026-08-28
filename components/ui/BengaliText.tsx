interface Props {
  children: string | null | undefined;
  className?: string;
}

/**
 * Renders a Bengali name with `lang="bn"` so the browser picks a font that has
 * the glyphs, and so screen readers switch pronunciation. Text is stored and
 * rendered exactly as it appears in the source menu.
 */
export function BengaliText({ children, className = '' }: Props) {
  if (!children) return null;
  return (
    <span lang="bn" className={`bn ${className}`}>
      {children}
    </span>
  );
}
