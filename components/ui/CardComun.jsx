export const CardComun = ({ children }) => {
  return (
    <div className="flex h-dvh md:max-h-[80vh] lg:justify-start justify-center lg:items-start items-center lg:w-fit w-full lg:min-w-119 mx-auto lg:p-0 overflow-hidden">
      <div className="relative min-h-140 h-full md:max-h-[80vh] w-full rounded-lg border border-foregroundLigth/10 mx-auto flex flex-col justify-center items-center py-6">
        <div className="pointer-events-none absolute size-96 bg-yellowTH rounded-full -right-42 -bottom-42 blur-3xl opacity-10" />
        <div className="pointer-events-none absolute size-72 bg-ancla rounded-full -left-34 -top-45 blur-3xl opacity-10" />
        <div className="size-full flex flex-col justify-start items-center overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
