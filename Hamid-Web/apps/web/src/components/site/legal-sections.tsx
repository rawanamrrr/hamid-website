import Link from "@/components/link";
import type { LegalSection } from "@/lib/content/pages";

export function LegalSections({ sections, updated, contactLabel }: { sections: LegalSection[]; updated?: string; contactLabel: string }) {
  return (
    <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto space-y-8 text-[#4A3026] leading-relaxed">
      {updated && <p className="text-sm text-[#6F5D4E]">{updated}</p>}
      {sections.map(({ title, body }) => (
        <div key={title} className="space-y-3">
          <h2 className="font-[family-name:var(--font-plus-jakarta)] text-xl font-semibold text-black">{title}</h2>
          {body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      ))}
      <Link href="/contact" className="inline-block font-semibold text-[#57392D] underline underline-offset-4">
        {contactLabel}
      </Link>
    </section>
  );
}
