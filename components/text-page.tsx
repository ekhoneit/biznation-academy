import { Rich } from "./rich";

export function TextPage({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-[760px] px-[18px] py-12">
      <a href="/">← হোম</a>
      <h1 className="t-h2 mb-6 mt-4"><Rich text={title} /></h1>
      <p className="text-soft"><Rich text={text} bold="text-strong" /></p>
    </main>
  );
}
