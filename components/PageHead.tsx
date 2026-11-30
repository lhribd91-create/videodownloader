// Shared centered heading used by the public pages (badge, title, optional intro line).
export default function PageHead({ badge, title, children, meta }: { badge?: string; title: string; children?: React.ReactNode; meta?: boolean }) {
  return (<div className="cx-head">{badge && <span className="badge">{badge}</span>}<h1>{title}</h1>{children && <p className={meta ? "lead cx-meta" : "lead"}>{children}</p>}</div>);
}
