import { Fragment, type ReactNode } from "react";

/** *komola*  ~lal~  **bold** + notun line. HTML kokhono render hoy na, tai XSS nai. */
export function Rich({ text, bold = "" }: { text: string; bold?: string }) {
  const parse = (line: string): ReactNode[] =>
    line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~[^~]+~)/g).map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <b key={i} className={bold}>{part.slice(2, -2)}</b>;
      if (/^\*[^*]+\*$/.test(part)) return <span key={i} className="text-flame-deep">{part.slice(1, -1)}</span>;
      if (/^~[^~]+~$/.test(part)) return <span key={i} className="text-alert">{part.slice(1, -1)}</span>;
      return part;
    });
  // Color/bold-er bhitore line break thakle duita line-ei mark thake
  const balanced = text.replace(/(\*\*|\*|~)([^*~]+)\1/g, (_, m: string, t: string) => t.split("\n").map((s) => (s ? m + s + m : s)).join("\n"));
  return balanced.split("\n").map((line, i) => <Fragment key={i}>{i > 0 && <br />}{parse(line)}</Fragment>);
}
