"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  doc,
  getDoc,
  query,
  collection,
  where,
  getDocs,
} from "firebase/firestore";
import { ExternalLink, FileSymlink, Phone } from "lucide-react";
import { db } from "@/lib/firebase/clientApp";
import { displayLinkedInPath } from "@/lib/utils/helpers/helpers";
import { SectionCard } from "@/components/ui/SectionCard";
import { Avatar } from "@/components/ui/Avatar";

export default function CandidatePublicProfile({ slug }) {
  const [pub, setPub] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;

    const fetchProfileBySlug = async () => {
      setLoading(true);
      try {
        // Buscar en candidatos_publico por vanityName
        const q = query(
          collection(db, "candidatos_publico"),
          where("vanityName", "==", slug)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setNotFound(true);
          return;
        }

        const pubDoc = querySnapshot.docs[0];
        const pubData = pubDoc.data();
        const uid = pubDoc.id;

        // Obtener datos del usuario
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.exists() ? userSnap.data() : {};

        setPub(pubData);
        setUser(userData);
      } catch (error) {
        console.error("Error fetching profile:", error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileBySlug();
  }, [slug]);

  const fullName = (p) => {
    const fn = (p?.firstName || "").trim();
    const ln = (p?.lastName || "").trim();
    const merged = `${fn} ${ln}`.trim();
    return merged || p?.vanityName || null;
  };

  if (loading) {
    return (
      <div className="size-full">
        <div className="h-full max-w-4xl mx-auto flex flex-col items-center justify-center z-10 mt-2 gap-6 px-4">
          <div className="w-full flex justify-between gap-6">
            <div className="h-96 w-1/2 skeleton" />
            <div className="h-96 w-1/2 flex flex-col gap-4">
              <div className="h-full w-full skeleton" />
              <div className="h-full w-full skeleton" />
            </div>
          </div>

          <div className="h-96 w-full skeleton" />
        </div>
      </div>
    );
  }

  if (notFound || !pub) {
    return (
      <div className="text-foreground">
        <div className="max-w-4xl mx-auto p-4 text-center">
          <h1 className="text-2xl font-bold mb-4">Perfil no encontrado</h1>
          <p>El perfil que buscas no existe o no está disponible.</p>
        </div>
      </div>
    );
  }

  const nameDisplay = fullName(pub) || "—";
  const loc = pub.location ?? { city: "", geographicArea: "", country: "" };

  return (
    <div className="text-foreground">
      <div className="max-w-4xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 lg:items-stretch">
          {/* ==== IZQUIERDA ==== */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            <SectionCard hFull headeContent={true}>
              <div className="flex flex-col items-start gap-4">
                <div className="md:size-38 size-20 rounded-full overflow-hidden">
                  <Avatar profile={pub.profilePictureUrl} user={user} />
                </div>

                <div className="min-w-0 w-full">
                  <div className="w-full flex flex-col justify-between items-start gap-2">
                    <div className="flex flex-col items-start justify-start">
                      <h1 className="text-xl md:text-3xl font-semibold text-foregroundLigth">
                        {nameDisplay}
                      </h1>
                      <p className="text-md font-semibold text-foreground">
                        {pub.localizedHeadline}
                      </p>
                      <div>
                        <p>
                          {loc.city} | {loc.geographicArea} | {loc.country}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl p-4 w-full flex items-end justify-around bg-yellowTH/2 border-yellowTH/20">
                      {pub.linkedinUrl && (
                        <Link
                          className="text-xs w-fit flex flex-col justify-center items-center"
                          target="_blank"
                          href={pub.linkedinUrl}
                        >
                          <i className="w-5 h-5 inline-block invert dark:invert-0 mr-2">
                            <img src="/iconos/linkedin.svg" alt="" />
                          </i>
                          {displayLinkedInPath(pub.linkedinUrl)}
                        </Link>
                      )}

                      {pub.phone && (
                        <div className="w-fit flex flex-col justify-center items-center">
                          <Phone className="w-7 h-7 text-foregroundLigth mr-2" />
                          <p className="text-xs">{pub.phone}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* ==== DERECHA ==== */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            {/* Hoja de vida */}
            {pub.cvUrl && (
              <SectionCard hFull title="Hoja de vida">
                <div className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4">
                  <Link
                    href={pub.cvUrl}
                    target="_blank"
                    className="flex items-center gap-2"
                  >
                    <FileSymlink className="w-5 h-5" />
                    Ver Hoja de vida
                  </Link>
                </div>
              </SectionCard>
            )}

            {/* Idiomas */}
            {pub.languages && pub.languages.length > 0 && (
              <SectionCard hFull title="Idiomas">
                <div className="space-y-3">
                  {pub.languages.map((lang, idx) => (
                    <div
                      key={idx}
                      className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4"
                    >
                      <div className="grid md:grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs opacity-60">Idioma</div>
                          <div className="mt-0.5">{lang.language ?? "—"}</div>
                        </div>
                        <div>
                          <div className="text-xs opacity-60">Nivel</div>
                          <div className="mt-0.5">{lang.level ?? "—"}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>
        </div>

        {/* Acerca de mí */}
        {pub.summary && typeof pub.summary === "string" && (
          <div className="w-full my-6">
            <SectionCard title="Acerca de mí">
              <div className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4">
                <p className="whitespace-pre-wrap">{pub.summary}</p>
              </div>

              {/* Aptitudes */}
              {pub.skills && pub.skills.length > 0 && (
                <>
                  <hr className="border-yellowTH/20 my-4" />
                  <h2 className="text-lg md:text-lg mb-4">Aptitudes</h2>
                  <div className="flex flex-wrap gap-2">
                    {pub.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1 text-sm rounded-full bg-background/50 border border-foreground/10"
                      >
                        <span className="normal-case first-letter:uppercase">
                          {skill.toLowerCase()}
                        </span>
                      </span>
                    ))}
                  </div>
                </>
              )}
            </SectionCard>
          </div>
        )}

        {/* Educación */}
        {pub.educations && pub.educations.length > 0 && (
          <div className="w-full my-6">
            <SectionCard title="Educación">
              <div className="space-y-3">
                {pub.educations.map((edu, idx) => (
                  <div
                    key={idx}
                    className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4"
                  >
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs opacity-60">Institución</div>
                        <div className="mt-0.5">{edu.schoolName ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Grado/Título</div>
                        <div className="mt-0.5">{edu.degreeName ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">
                          Área de estudio
                        </div>
                        <div className="mt-0.5">{edu.fieldOfStudy ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Período</div>
                        <div className="mt-0.5">
                          {edu.startYear && edu.endYear
                            ? `${edu.startYear} - ${edu.endYear}`
                            : edu.startYear || edu.endYear || "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {/* Certificaciones */}
        {pub.certifications && pub.certifications.length > 0 && (
          <div className="w-full my-6">
            <SectionCard title="Certificaciones">
              <div className="space-y-3">
                {pub.certifications.map((cert, idx) => (
                  <div
                    key={idx}
                    className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4"
                  >
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs opacity-60">Plataforma</div>
                        <div className="mt-0.5">{cert.authority ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Nombre</div>
                        <div className="mt-0.5">{cert.name ?? "—"}</div>
                      </div>
                      {cert.url && (
                        <div className="col-span-2">
                          <div className="text-xs opacity-60">
                            Certificación
                          </div>
                          <Link
                            href={cert.url}
                            target="_blank"
                            className="flex items-center gap-2 mt-0.5"
                          >
                            <ExternalLink className="w-4 h-4" />
                            Ver certificación
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {/* Experiencia */}
        {pub.positions && pub.positions.length > 0 && (
          <div className="w-full my-6">
            <SectionCard title="Experiencia">
              <div className="space-y-3">
                {pub.positions.map((pos, idx) => (
                  <div
                    key={idx}
                    className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4 space-y-3"
                  >
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs opacity-60">Título</div>
                        <div className="mt-0.5">{pos.title ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Empresa</div>
                        <div className="mt-0.5">{pos.companyName ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Ubicación</div>
                        <div className="mt-0.5">{pos.location ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-60">Período</div>
                        <div className="mt-0.5">
                          {pos.startYear && pos.endYear
                            ? `${pos.startYear} - ${pos.endYear}`
                            : pos.startYear || pos.endYear || "—"}
                        </div>
                      </div>
                    </div>
                    {pos.description && (
                      <div className="col-span-2">
                        <div className="text-xs opacity-60">Descripción</div>
                        <div className="mt-0.5 whitespace-pre-wrap">
                          {pos.description}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}
      </div>
    </div>
  );
}
