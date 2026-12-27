"use client";

/** Click ta server-e janay, kintu WhatsApp khulte ektuo deri koray na. */
export function GroupLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  return (
    <a href={href ?? "/join"} rel="noopener noreferrer" onClick={() => { if (href) try { navigator.sendBeacon("/join/clicked"); } catch { /* link tobuo khulbe */ } }}
      className="btn min-h-16 w-full max-w-[400px] rounded-[10px] bg-[#0b7a3b] px-6 py-4 font-heading text-[20px] text-white hover:text-white">{children}</a>
  );
}
