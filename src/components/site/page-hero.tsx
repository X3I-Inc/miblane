export function PageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <section className="gradient-obsidian pt-16 pb-16 text-white">
      <div className="container">
        {eyebrow && (
          <div className="mb-3 text-xs font-semibold uppercase tracking-luxe text-gold">
            {eyebrow}
          </div>
        )}
        <h1 className="max-w-3xl font-serif text-4xl font-semibold sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-5 max-w-2xl text-lg text-white/70">{description}</p>
        )}
      </div>
      <div className="gold-line mt-16 h-px" />
    </section>
  );
}
