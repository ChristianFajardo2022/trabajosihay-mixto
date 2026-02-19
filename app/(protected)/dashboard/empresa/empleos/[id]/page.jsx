"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { db } from "@/lib/firebase/clientApp";
import { doc, getDoc } from "firebase/firestore";
import { listApplicants, updateApplicationStatus } from "@/lib/firestore/jobs";
import { chatWithDashboardIA } from "@/lib/gemini/ChatDashboard";
import { useAuthStore } from "@/store/useAuthStore";
import {
  createThread,
  appendMessage,
  listenMessages,
} from "@/lib/firestore/employerChat";

// ✅ utils: desde lib (no components)
import {
  sanitizeJobForServer,
  calculateExperienceYears,
  normalizeCandidateProfile,
} from "@/components/recruiting/utils";

// UI existentes
import CompareDrawer from "@/components/recruiting/CompareDrawer";
import BulkActionsBar from "@/components/recruiting/BulkActionsBar";
import DecisionModal from "@/components/recruiting/DecisionModal";

// Nuevos wrappers
import JobHeader from "@/components/recruiting/JobHeader";
import CandidatesPane from "@/components/recruiting/CandidatesPane";
import ProfileSidebar from "@/components/recruiting/ProfileSidebar"; // ❗️solo una vez
import ChatWithAI from "@/components/recruiting/ChatWithAI";
import { Loading } from "@/components/loaders/Loading";
import { AutoBreadcrumbs } from "@/components/ui/Breadcrumbs";

export default function Page() {
  const router = useRouter();
  const search = useSearchParams();

  const [openChat, setOpenChat] = useState(false);

  // cuando haya ?chat=... -> abrir modal
  useEffect(() => {
    const hasChat = !!search.get("chat");
    setOpenChat(hasChat);
  }, [search]);

  // helper para cerrar y limpiar el query param
  const closeChat = () => {
    const params = new URLSearchParams(search.toString());
    params.delete("chat");
    router.replace(`?${params.toString()}`, { scroll: false });
    setOpenChat(false);
  };

  const [openProfile, setOpenProfile] = useState(false);
  const [initialTab, setInitialTab] = useState("profile");
  const { id } = useParams();
  const { user } = useAuthStore();

  // State principales
  const [threadId, setThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [job, setJob] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Nuevo state para manejar todos los perfiles de candidatos
  const [candidateProfiles, setCandidateProfiles] = useState(new Map());
  const [profilesLoading, setProfilesLoading] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);

  // Filtros / compare / scorecard / decision
  const [filters, setFilters] = useState({
    query: "",
    city: null,
    minExp: null,
    hasSkills: [],
    status: null,
    sortBy: "aiScore", // ✅ Valor por defecto cambiado a aiScore
  });
  const [checked, setChecked] = useState(new Set());
  const [openCompare, setOpenCompare] = useState(false);

  const [scoreRows, setScoreRows] = useState([
    {
      competency: "Experiencia en agencias (ATL/BTL)",
      weight: 0.35,
      score: 80,
    },
    { competency: "Gestión de CRM", weight: 0.2, score: 70 },
    { competency: "Habilidades comerciales", weight: 0.3, score: 85 },
    { competency: "Ajuste cultural", weight: 0.15, score: 70 },
  ]);

  const [openDecision, setOpenDecision] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);

  // Effects
  useEffect(() => {
    const cid = search.get("chat");
    setThreadId(cid);
  }, [search]);

  useEffect(() => {
    if (!user?.uid || !threadId) return;
    const unsub = listenMessages({
      uid: user.uid,
      threadId,
      onChange: setMessages,
    });
    return () => unsub?.();
  }, [user?.uid, threadId]);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const jsnap = await getDoc(doc(db, "jobs", String(id)));
        if (alive)
          setJob(jsnap.exists() ? { id: jsnap.id, ...jsnap.data() } : null);
        const list = await listApplicants(String(id));
        if (alive) {
          setApps(list);

          // Cargar perfiles de todos los candidatos
          setProfilesLoading(true);
          const profilesMap = new Map();
          const profilePromises = list.map(async (app) => {
            if (app.candidateId) {
              try {
                const profileSnap = await getDoc(
                  doc(db, "candidatos_publico", app.candidateId)
                );
                if (profileSnap.exists()) {
                  const rawProfile = profileSnap.data();
                  const normalizedProfile =
                    normalizeCandidateProfile(rawProfile);
                  profilesMap.set(app.candidateId, {
                    id: profileSnap.id,
                    ...rawProfile,
                    ...normalizedProfile, // Incluir los datos normalizados con experienceYears calculado
                  });
                }
              } catch (error) {
                console.error(
                  `Error loading profile for ${app.candidateId}:`,
                  error
                );
              }
            }
          });

          await Promise.all(profilePromises);
          if (alive) {
            setCandidateProfiles(profilesMap);
            setProfilesLoading(false);
          }
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!selected?.candidateId) {
      setProfile(null);
      return;
    }

    // Usar el perfil ya cargado del Map
    const existingProfile = candidateProfiles.get(selected.candidateId);
    if (existingProfile) {
      setProfile(existingProfile);
      setProfileLoading(false);
    } else {
      // Si por alguna razón no está en el Map, cargarlo individualmente
      setProfileLoading(true);
      getDoc(doc(db, "candidatos_publico", selected.candidateId))
        .then((psnap) => {
          if (psnap.exists()) {
            const rawProfile = psnap.data();
            const normalizedProfile = normalizeCandidateProfile(rawProfile);
            const profileData = {
              id: psnap.id,
              ...rawProfile,
              ...normalizedProfile, // Incluir los datos normalizados con experienceYears calculado
            };
            setProfile(profileData);

            // Agregarlo al Map para futuras referencias
            setCandidateProfiles((prev) =>
              new Map(prev).set(selected.candidateId, profileData)
            );
          } else {
            setProfile(null);
          }
        })
        .catch((error) => {
          console.error("Error loading individual profile:", error);
          setProfile(null);
        })
        .finally(() => {
          setProfileLoading(false);
        });
    }
  }, [selected?.candidateId, candidateProfiles]);

  // Memos
  const qById = useMemo(() => {
    const map = {};
    for (const q of job?.screeningQuestions ?? []) {
      const qid = String(q.id ?? "");
      if (qid) map[qid] = q.question ?? "";
    }
    return map;
  }, [job?.screeningQuestions]);

  const skillsUniverse = useMemo(
    () =>
      Array.from(
        new Set(
          (apps ?? []).flatMap((a) => {
            const profile = candidateProfiles.get(a?.candidateId) || {};
            return Array.isArray(profile?.skills) ? profile.skills : [];
          })
        )
      ),
    [apps, candidateProfiles]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          (apps ?? [])
            .map((a) => {
              const profile = candidateProfiles.get(a?.candidateId) || {};
              return profile?.location?.city || profile?.city;
            })
            .filter(Boolean)
        )
      ),
    [apps, candidateProfiles]
  );

  const appsForList = useMemo(() => {
    return (apps ?? []).map((a) => {
      // Usar el perfil cargado en lugar del candidateSnapshot
      const profile = candidateProfiles.get(a?.candidateId) || {};

      const name =
        a?.candidateName ||
        profile?.fullName ||
        profile?.name ||
        [profile?.firstName, profile?.lastName]
          .filter(Boolean)
          .join(" ")
          .trim() ||
        a?.candidateId ||
        "—";
      const headline =
        a?.candidateHeadline ||
        profile?.headline ||
        profile?.localizedHeadline ||
        "—";
      const city = profile?.location?.city || profile?.city || null;
      const expYears = profile?.experienceYears || 0;
      const aiScore = a?.aiScore ?? null;
      const linkedInProfile = profile?.linkedinUrl || null;
      return {
        id: a.id,
        name,
        headline,
        city,
        expYears,
        aiScore,
        status: a?.status ?? "APPLIED",
        skills: Array.isArray(profile?.skills) ? profile.skills : [],
        avatar: profile?.profilePictureUrl || profile?.avatar || null,
        _raw: a,
        linkedInProfile,
        profile, // Agregamos el perfil completo para referencia
      };
    });
  }, [apps, candidateProfiles]);

  const filtered = useMemo(() => {
    let arr = [...appsForList];

    if (filters.query) {
      const q = filters.query.toLowerCase();

      arr = arr.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.headline ?? "").toLowerCase().includes(q)
      );
    }
    if (filters.city) arr = arr.filter((c) => c.city === filters.city);
    if (filters.minExp != null)
      arr = arr.filter((c) => (c.expYears ?? 0) >= filters.minExp);
    if (filters.status)
      arr = arr.filter((c) => (c.status ?? "APPLIED") === filters.status);
    if (filters.hasSkills.length) {
      arr = arr.filter((c) =>
        filters.hasSkills.every((s) => (c.skills ?? []).includes(s))
      );
    }
    switch (filters.sortBy) {
      case "aiScore":
        arr.sort((a, b) => (b.aiScore ?? 0) - (a.aiScore ?? 0));
        break;
      case "experience":
        arr.sort((a, b) => (b.expYears ?? 0) - (a.expYears ?? 0));
        break;
      case "recent":
      default:
        break;
    }
    return arr;
  }, [appsForList, filters]);

  const topByAI = useMemo(() => {
    return [...appsForList]
      .sort((a, b) => (b.aiScore ?? 0) - (a.aiScore ?? 0))
      .slice(0, 4);
  }, [appsForList]);

  // Helpers
  const toggleCheck = (id, val) => {
    const next = new Set(checked);
    if (val) next.add(id);
    else next.delete(id);
    setChecked(next);
  };

  const onChangeStatus = async (app, next) => {
    await updateApplicationStatus(String(id), app.id, next);
    setApps((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, status: next } : a))
    );
    if (selected?.id === app.id) setSelected((s) => ({ ...s, status: next }));
  };

  const handleChangeStatus = (idApp, next) => {
    const target = apps.find((x) => x.id === idApp);
    if (!target) return;
    onChangeStatus(target, next);
  };

  const handleSendChat = async () => {
    const msg = chatInput.trim();
    if (!msg || chatLoading || !user?.uid) return;

    setChatLoading(true);
    setChatError(null);

    let tid = threadId;

    try {
      if (!tid) {
        tid = await createThread({
          uid: user.uid,
          jobId: String(id),
          title: `${job?.title || "Vacante"} · Chat`,
        });
        setThreadId(tid);
        router.replace(`?chat=${tid}`);
      }

      await appendMessage({
        uid: user.uid,
        threadId: tid,
        role: "user",
        content: msg,
      });

      const history = messages
        .map((m) => ({
          user: m.role === "user" ? m.content : undefined,
          ia: m.role === "ai" ? m.content : undefined,
        }))
        .filter((h) => h.user || h.ia);

      const safeJob = sanitizeJobForServer(job);

      const res = await chatWithDashboardIA({
        jobDetails: safeJob,
        jobId: job?.id,
        message: msg,
        history,
      });

      if (res.success) {
        const jsonString =
          typeof res.success === "string"
            ? res.success
            : JSON.stringify(res.success);
        await appendMessage({
          uid: user.uid,
          threadId: tid,
          role: "ai",
          content: jsonString,
        });
      } else {
        setChatError(res.error);
      }
    } catch (e) {
      console.error(e);
      setChatError("Error al enviar mensaje.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  // UI
  if (loading) {
    return (
      <div className="size-full flex flex-col items-center justify-center max-w-4xl mx-auto">
        <div className="size-full">
          <div className="h-full max-w-4xl mx-auto flex flex-col items-center justify-center z-10 mt-2 gap-6 px-4">
            <div className="h-20 w-1/2 self-start skeleton" />
            <div className="h-120 w-full skeleton" />
            <div className="h-20 w-1/3 skeleton self-start" />
            <div className="w-full flex justify-between gap-6">
              <div className="h-120 w-1/2 flex flex-col gap-4">
                <div className="h-full w-full skeleton" />
                <div className="h-full w-full skeleton" />
              </div>
              <div className="h-120 w-1/2 flex flex-col gap-4">
                <div className="h-full w-full skeleton" />
                <div className="h-full w-full skeleton" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (profilesLoading) {
    return (
      <div className="size-full flex flex-col items-center max-w-4xl mx-auto p-6 ">
        <Loading />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="h-full flex flex-col items-center w-full max-w-4xl mx-auto p-6 ">
        <div className="w-full">
          <AutoBreadcrumbs overrideLastItem="Oferta no encontrada" />
        </div>
        <div className="flex flex-col items-center justify-center flex-1">
          <p className="mb-4 text-lg font-semibold text-gray-300">
            Oferta no encontrada
          </p>
          <p className="text-gray-400 text-center">
            La oferta que buscas no existe o ha sido eliminada.
          </p>
        </div>
      </div>
    );
  }

  const totalApps = job.applicationsCount ?? apps.length ?? 0;

  return (
    <div className="h-full flex flex-col items-center w-full max-w-4xl mx-auto md:p-6">
      {/* Breadcrumbs */}
      <div className="w-full">
        <AutoBreadcrumbs overrideLastItem={job?.title} />
      </div>

      {/* Encabezado */}
      <JobHeader job={job} totalApps={totalApps} />
      {/* Cuerpo */}
      <div className="w-full pb-40">
        <CandidatesPane
          filters={filters}
          setFilters={setFilters}
          skillsUniverse={skillsUniverse}
          cities={cities}
          filtered={filtered}
          apps={apps}
          topByAI={topByAI}
          checked={checked}
          jobId={String(id)} // ✅ Pasar el jobId
          toggleCheck={(id, val) => toggleCheck(id, val)}
          onOpenCompare={() => setOpenCompare(true)}
          onRowClick={(c, tab = "profile") => {
            const original = apps.find((a) => a.id === c.id);
            if (original) {
              // Enriquecemos el selected con el perfil completo
              const enrichedSelected = {
                ...original,
                profile: c.profile, // El perfil ya está disponible en c
              };
              
              // Establecer el tab ANTES de abrir el modal
              setInitialTab(tab);
              setSelected(enrichedSelected);
              setOpenProfile(true); // ✅ abrir modal al seleccionar
            }
          }}
          onChangeStatus={handleChangeStatus}
        />

        {/* Modal de perfil */}
        <ProfileSidebar
          open={openProfile}
          onClose={() => {
            setOpenProfile(false);
            setInitialTab("profile"); // Reset tab cuando se cierre
          }}
          selected={selected}
          profile={profile}
          profileLoading={profileLoading}
          scoreRows={scoreRows}
          onChangeScoreRows={setScoreRows}
          qById={qById}
          jobId={String(id)} // ← AQUI
          applicationId={selected?.id ?? ""} // ← AQUI
          interview={apps || []} // ← Pasar apps como array
          initialTab={initialTab} // ← Pasar el tab inicial
          onRequestDecision={(suggestion) => {
            setAiSuggestion(suggestion);
            setOpenDecision(true);
          }}
        />
      </div>
      {/* Chat IA */}
      <ChatWithAI
        jobTitle={job.title}
        messages={messages}
        chatLoading={chatLoading}
        chatError={chatError}
        chatInput={chatInput}
        setChatInput={setChatInput}
        handleSendChat={handleSendChat}
        // control del modal
        open={openChat}
        onOpenChange={(v) => (v ? setOpenChat(true) : closeChat())}
      />
      {/* Acciones masivas + Comparador */}
      <BulkActionsBar
        count={checked.size}
        onShortlist={() => console.log("Shortlist ->", Array.from(checked))}
        onReject={() => console.log("Reject ->", Array.from(checked))}
        onRequestInfo={() =>
          console.log("Request info ->", Array.from(checked))
        }
      />
      <CompareDrawer
        open={openCompare}
        onClose={() => setOpenCompare(false)}
        data={Array.from(checked)
          .map((cid) => filtered.find((c) => c.id === cid))
          .filter(Boolean)}
      />
      {/* ✅ DecisionModal realmente renderizado */}
      <DecisionModal
        open={openDecision}
        onClose={() => setOpenDecision(false)}
        candidate={
          selected && {
            id: selected.id,
            name: selected.candidateName,
            headline: selected.candidateHeadline,
            aiScore: selected.aiScore,
          }
        }
        defaultStatus={selected?.status || "IN_REVIEW"}
        suggestion={aiSuggestion}
        onConfirm={({ status, note, candidateId }) => {
          const target = apps.find((x) => x.id === candidateId) || selected;
          if (target) onChangeStatus(target, status);
          console.log("Nota interna:", note);
          setOpenDecision(false);
        }}
      />
    </div>
  );
}
