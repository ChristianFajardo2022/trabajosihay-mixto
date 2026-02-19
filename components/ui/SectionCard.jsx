export function SectionCard({
  headeContent,
  title,
  children,
  noPadding = false,
  hFull = false,
}) {
  return (
    <section
      className={`${
        headeContent
          ? "bg-backgroundLigth border-foregroundLigth/20 dark:bg-yellowTH/14 dark:border-yellowTH/35"
          : "bg-backgroundLigth/70 border-foregroundLigth/15 dark:bg-yellowTH/12 dark:border-yellowTH/20"
      } rounded-2xl relative w-full ${hFull ? "h-full" : ""} border ${
        noPadding ? "p-0" : "p-5 md:p-6"
      }`}
    >
      {title ? (
        <h2 className="text-lg md:text-xl font-semibold mb-4">{title}</h2>
      ) : null}
      {children}
    </section>
  );
}
