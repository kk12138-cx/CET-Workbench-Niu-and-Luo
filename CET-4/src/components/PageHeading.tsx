import type { ReactNode } from 'react';

interface PageHeadingProps {
  eyebrow: string;
  title: string;
  accent?: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeading({
  eyebrow,
  title,
  accent,
  description,
  actions,
}: PageHeadingProps) {
  return (
    <header className="page-head">
      <div className="page-head-copy">
        <div className="eyebrow">
          <span className="eyebrow-mark" aria-hidden />
          {eyebrow}
        </div>
        <h1 className="page-title">
          {title}
          {accent && <em className="page-title-accent">{accent}</em>}
        </h1>
        <p className="page-desc">{description}</p>
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}
