// app/empleos/[slug]/page.jsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobBySlug, listRecentJobs } from "@/lib/firestore/jobs";
import ApplyPanel from "@/components/jobs/ApplyPanel"; // <- client component
import { AsideSingleJob } from "@/components/single-job/AsideSingleJob";
import { getEmployerPublic } from "@/lib/firestore/getEmpleadorPublic";
import { Stars } from "@/components/animations/iaStart";

export const dynamic = "force-dynamic";

/** Convierte Timestamps y valores no serializables a tipos planos */
function dehydrateJob(job) {
  if (!job) return null;
  const asMillis = (t) =>
    t && typeof t.toMillis === "function" ? t.toMillis() : t ?? null;

  return {
    id: job.id ?? null,
    slug: job.slug ?? null,
    title: job.title ?? "",
    companyId: job.companyId ?? null,
    companyName: job.companyName ?? "",
    description: job.description ?? "",
    employmentType: job.employmentType ?? null,
    workplaceType: job.workplaceType ?? null,
    seniorityLevel: job.seniorityLevel ?? null,
    jobFunctions: Array.isArray(job.jobFunctions) ? job.jobFunctions : [],
    industries: Array.isArray(job.industries) ? job.industries : [],
    skills: Array.isArray(job.skills) ? job.skills : [],
    benefits: Array.isArray(job.benefits) ? job.benefits : [],
    location: {
      city: job.location?.city ?? null,
      region: job.location?.region ?? null,
      countryCode: job.location?.countryCode ?? null,
    },
    salary: {
      currency: job.salary?.currency ?? "USD",
      min: job.salary?.min ?? null,
      max: job.salary?.max ?? null,
      period: job.salary?.period ?? "YEAR",
    },
    visibilityStatus: job.visibilityStatus ?? "OPEN",
    postedAt: asMillis(job.postedAt),
    validThrough: asMillis(job.validThrough),
    applicationsCount: job.applicationsCount ?? 0,
    screeningQuestions: Array.isArray(job.screeningQuestions)
      ? job.screeningQuestions
          .filter(Boolean) // ⬅️ evita 'undefined' en el array
          .map((q) => ({
            id: String(q?.id ?? Math.random().toString(36).slice(2, 10)),
            type: q?.type ?? "TEXT",
            question: q?.question ?? "",
            required: !!q?.required,
            options: Array.isArray(q?.options)
              ? q.options.filter(Boolean).map(String)
              : [],
            knockout: !!q?.knockout,
            expectedAnswer:
              q?.expectedAnswer === undefined ? null : q.expectedAnswer,
          }))
      : [],
  };
}

/** Versión ligera para el sidebar de “recientes” */
function dehydrateJobListItem(job) {
  return {
    id: job.id,
    slug: job.slug,
    title: job.title ?? "",
    companyName: job.companyName ?? "",
    location: {
      city: job.location?.city ?? null,
      countryCode: job.location?.countryCode ?? null,
    },
    postedAt:
      job.postedAt && typeof job.postedAt.toMillis === "function"
        ? job.postedAt.toMillis()
        : null,
  };
}

function fmtDate(msOrNull) {
  if (!msOrNull) return null;
  try {
    const d =
      typeof msOrNull === "number" ? new Date(msOrNull) : new Date(msOrNull);
    return d.toLocaleDateString();
  } catch {
    return null;
  }
}

function fmtSalary(salary) {
  if (!salary || (!salary.min && !salary.max)) return null;
  const { currency = "USD", min, max, period = "YEAR" } = salary;
  const p =
    { YEAR: "año", MONTH: "mes", WEEK: "semana", DAY: "día" }[period] ?? "año";
  const nf = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
  if (min && max) return `${nf.format(min)} – ${nf.format(max)} / ${p}`;
  if (min) return `Desde ${nf.format(min)} / ${p}`;
  if (max) return `Hasta ${nf.format(max)} / ${p}`;
  return null;
}

export default async function JobDetailPage({ params }) {
  const { slug } = await params;
  const raw = await getJobBySlug(slug);
  if (!raw) return notFound();

  const job = dehydrateJob(raw);
  const recentRaw = await listRecentJobs({ excludeJobId: job.id });
  const recent = recentRaw.map(dehydrateJobListItem);
  const companydata = await getEmployerPublic(job.companyId);

  console.log(companydata.foundedOn);

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 lg:py-6 2xl:px-0">
      <div className="flex">
        {/* <div className="grid gap-6 md:grid-cols-12"> */}
        {/* Sidebar izquierdo: otras ofertas */}
        {/* <AsideSingleJob recent={recent} /> */}

        <article className="w-full space-y-6 pb-10">
          <header className={`space-y-2 p-4  `}>
            {!!job.industries.length && (
              <section>
                <div className="flex flex-wrap gap-2">
                  {job.industries.map((ind) => (
                    <span
                      key={ind}
                      className={`rounded-full border border-foreground/30 px-2 py-1 text-xs ${style.normalCase}`}
                    >
                      {ind}
                    </span>
                  ))}
                </div>
              </section>
            )}
            <h1
              className={`text-2xl md:text-3xl font-bold normal-case first-letter:uppercase  ${style.normalCase}`}
            >
              {job.title.toLowerCase()}
              {/*  {job.companyId} */}
            </h1>
            <div className="text-sm opacity-80">
              <span className={`inline-block  ${style.normalCase}`}>
                {job.companyName.toLowerCase()}
              </span>
              {job.location?.city ? ` · ${job.location.city}` : ""}{" "}
              {job.location?.region ? `, ${job.location.region}` : ""}{" "}
              {job.location?.countryCode ?? ""}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {job.employmentType && (
                <span className="rounded-full border border-foreground/30 px-3 py-1 text-xs">
                  {job.employmentType.replaceAll("_", " ")}
                </span>
              )}
              {job.workplaceType && (
                <span className="rounded-full border border-foreground/30 px-3 py-1 text-xs">
                  {job.workplaceType.replaceAll("_", " ")}
                </span>
              )}
              {job.seniorityLevel && (
                <span className="rounded-full border border-foreground/30 px-3 py-1 text-xs">
                  {job.seniorityLevel.replaceAll("_", " ")}
                </span>
              )}
              {fmtSalary(job.salary) && (
                <span className="rounded-full border border-foreground/30 px-3 py-1 text-xs">
                  {fmtSalary(job.salary)}
                </span>
              )}
            </div>

            <div className="text-xs opacity-60">
              Publicado: {fmtDate(job.postedAt) ?? "—"}
              {job.validThrough
                ? ` · Cierra: ${fmtDate(job.validThrough)}`
                : ""}
            </div>
          </header>
          <hr className="border-foreground/10" />
          {!!job.skills.length && (
            <section className={style.section}>
              <h2 className="mb-2 text-lg font-semibold">Aptitudes</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((s) => (
                  <span
                    key={s}
                    className={`rounded-full border border-foreground/30 px-2 py-1 text-xs ${style.normalCase}`}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          {job.description && (
            <section className={style.section}>
              <h2 className="mb-2 text-lg font-semibold">Descripción</h2>
              <div
                className={`prose prose-invert max-w-none whitespace-pre-wrap leading-relaxed ${style.normalCase}`}
              >
                {job.description}
              </div>
            </section>
          )}

          {!!job.jobFunctions.length && (
            <section className={style.section}>
              <h2 className="mb-2 text-lg font-semibold">
                Funciones del puesto
              </h2>
              <ul className="list-disc pl-5 space-y-1">
                {job.jobFunctions.map((f, i) => (
                  <li
                    key={`${f}-${i}`}
                    className={`opacity-90 ${style.normalCase}`}
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!job.benefits.length && (
            <section className={style.section}>
              <h2 className="mb-2 text-lg font-semibold">Beneficios</h2>
              <ul className="list-disc pl-5 space-y-1">
                {job.benefits.map((b, i) => (
                  <li
                    key={`${b}-${i}`}
                    className={`opacity-90 ${style.normalCase}`}
                  >
                    {b}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="w-full ">
            {companydata && (
              <div
                key={companydata.id}
                className="mb-6 p-4 bg-backgroundLigth rounded-lg"
              >
                {/* Header */}
                <div className="flex items-start gap-3">
                  {companydata.logoUrl ? (
                    <img
                      src={companydata.logoUrl}
                      alt={`${companydata.name} logo`}
                      className="w-12 h-12 object-contain mb-2"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-foregroundLigth flex items-center justify-center rounded-full mb-2">
                      <span className="text-3xl text-white">
                        {companydata.name ? companydata.name.charAt(0) : "E"}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold leading-tight">
                      {companydata.name}
                    </div>

                    <div className="text-xs opacity-60">
                      {[
                        companydata.location.city,
                        companydata.location.region,
                        companydata.location.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                    <div className="text-xs opacity-70">
                      {companydata.website && (
                        <a
                          href={companydata.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {companydata.website.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sobre mí */}
                {companydata.description && (
                  <section className="mt-4">
                    <h3 className="text-sm font-semibold mb-1">Acerca de</h3>
                    <p className="text-sm opacity-90 whitespace-pre-wrap">
                      {companydata.description}
                    </p>
                  </section>
                )}
                {companydata.foundedOn && (
                  <section className="mt-4">
                    <h3 className="text-sm font-semibold mb-1">Desde</h3>
                    <p className="text-sm opacity-90 whitespace-pre-wrap">
                      {companydata.foundedOn.year}
                    </p>
                  </section>
                )}
                {companydata.industries && (
                  <section className="mt-4">
                    <h3 className="text-sm font-semibold mb-1">Industrias</h3>
                    <div className="flex flex-wrap gap-2">
                      {companydata.industries.map((ind) => (
                        <span
                          key={ind}
                          className={`rounded-full border border-foreground/30 px-2 py-1 text-xs ${style.normalCase}`}
                        >
                          {ind}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </section>
          <section
            className={`fixed bottom-0 w-full h-18 overflow-hidden left-[calc(50%-2px)] -translate-x-1/2 bg-backgroundLigth/10 backdrop-blur-xl border-t border-x rounded-t-lg border-foreground/10`}
          >
            <div className="h-full max-w-2xl mx-auto">
              <div className="size-full flex justify-between gap-14 items-center px-4">
                <div className="w-fit flex items-end gap-6">
                  <div className="flex justify-start items-center flex-col">
                    <h6
                      className={`text-sm md:text-lg font-bold normal-case first-letter:uppercase  ${style.normalCase}`}
                    >
                      {job.title.toLowerCase()}
                    </h6>
                    <span className="text-xs opacity-60 w-full text-start">
                      {`Oferta cierra el ${fmtDate(job.validThrough)}`}
                    </span>
                  </div>
                  <div className="flex justify-end items-center flex-col">
                    <Stars />
                    <span className="text-xs opacity-60 w-full text-start">
                      Asistida
                    </span>
                  </div>
                </div>
                <button className="text-xl cursor-pointer bg-yellowTHLight hover:bg-yellowTH px-4 py-1 rounded-lg  text-black">
                  Aplicar
                </button>
              </div>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const raw = await getJobBySlug(slug);
  if (!raw) return { title: "Oferta no encontrada" };
  const job = dehydrateJob(raw);
  return {
    title: `${job.title} en ${job.companyName}`,
    description: job.description?.slice(0, 160) ?? "",
    alternates: { canonical: `/empleos/${job.slug}` },
  };
}

const style = {
  section: "bg-backgroundLigth p-4 rounded-lg",
  normalCase: "normal-case first-letter:uppercase",
};
