export function SimplePageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="bg-gradient-to-b from-[#3A261E] to-[#1C120E] px-5 md:px-16 py-14 md:py-24">
      <div className="max-w-[1280px] mx-auto text-center space-y-4">
        {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFE2C6]">{eyebrow}</span>}
        <h1 className="font-[family-name:var(--font-plus-jakarta)] text-3xl md:text-5xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-[#FEE5C9] md:text-lg max-w-xl mx-auto">{subtitle}</p>}
      </div>
    </section>
  );
}
