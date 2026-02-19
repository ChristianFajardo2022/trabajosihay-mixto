// app/dashboard/empresa/empleos/page.jsx
"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  startAfter,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useAuthStore } from "@/store/useAuthStore";
import { db } from "@/lib/firebase/clientApp";
import { deleteJob } from "@/lib/firestore/jobs";
import {
  ArrowUpWideNarrow,
  Captions,
  CaptionsOff,
  Check,
  CircleSlash,
  Copy,
  EyeIcon,
  Pause,
  Play,
  Plus,
  Power,
  PowerOff,
  SquarePen,
  Trash,
} from "lucide-react";
import { JobBreadcrumbs } from "@/components/ui/Breadcrumbs";

function isMissingIndexError(error) {
  const code = String(error?.code || "");
  const msg = String(error?.message || "");
  return code.includes("failed-precondition") || msg.includes("requires an index");
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts?.seconds === "number") return ts.seconds * 1000;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function Badge({ children, variant = "default" }) {
  const cls =
    variant === "success"
      ? "bg-confirm"
      : variant === "warning"
      ? "bg-cancelado"
      : "bg-foregroundLigth";
  return <span className={`size-2 rounded-full ${cls}`} />;
}

export default function EmployerJobsPage() {
  const { user } = useAuthStore();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null); // { type: "success" | "error", message: string }

  // Usamos un ref para no meter "cursor" en dependencias y evitar loops
  const cursorRef = useRef(null);
  const toastTimerRef = useRef(null);
  const pageSize = 10;

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Carga una página (inicial o siguiente)
  const fetchPage = useCallback(
    async ({ append = false } = {}) => {
      if (!user?.uid) return;

      const base = [
        where("companyId", "==", user.uid),
        orderBy("postedAt", "desc"),
        limit(pageSize),
      ];

      const q =
        cursorRef.current && append
          ? query(
              collection(db, "jobs"),
              ...base,
              startAfter(cursorRef.current)
            )
          : query(collection(db, "jobs"), ...base);

      try {
        const snap = await getDocs(q);
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        if (append) {
          setRows((prev) => [...prev, ...docs]);
        } else {
          setRows(docs);
        }

        cursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
        setHasMore(snap.docs.length === pageSize);
      } catch (error) {
        if (!isMissingIndexError(error)) throw error;

        const fallbackSnap = await getDocs(
          query(collection(db, "jobs"), where("companyId", "==", user.uid), limit(200))
        );

        const fallbackRows = fallbackSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => toMillis(b?.postedAt) - toMillis(a?.postedAt));

        setRows(fallbackRows);
        cursorRef.current = null;
        setHasMore(false);
      }
    },
    [user?.uid] // 👈 sólo cambia cuando cambia el uid
  );

  // Carga inicial
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user?.uid) return;
      setLoading(true);
      cursorRef.current = null; // reset de paginación al cambiar de usuario
      try {
        await fetchPage({ append: false });
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.uid, fetchPage]);

  const loadMore = async () => {
    if (!hasMore || moreLoading) return;
    setMoreLoading(true);
    try {
      await fetchPage({ append: true });
    } finally {
      setMoreLoading(false);
    }
  };

  const toggleStatus = async (job) => {
    const next =
      job.visibilityStatus === "OPEN"
        ? "CLOSED"
        : job.visibilityStatus === "CLOSED"
        ? "OPEN"
        : "OPEN";
    await updateDoc(doc(db, "jobs", job.id), {
      visibilityStatus: next,
      updatedAt: serverTimestamp(),
    });
    setRows((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, visibilityStatus: next } : j))
    );
  };

  const onDelete = async (job) => {
    const ok = window.confirm(
      `¿Eliminar la oferta “${job.title}”? Esta acción borrará también todas sus postulaciones.`
    );
    if (!ok) return;

    setDeletingId(job.id);
    try {
      await deleteJob(job.id);
      setRows((prev) => prev.filter((j) => j.id !== job.id));
    } catch (e) {
      alert(e?.message || "No se pudo eliminar la oferta.");
    } finally {
      setDeletingId(null);
    }
  };

  const onCopyLink = async (job) => {
    if (!job?.slug) {
      showToast("error", "Esta oferta aun no tiene URL publica disponible.");
      return;
    }

    const url = `${window.location.origin}/empleos/${job.slug}`;
    const fallbackCopy = (text) => {
      const input = document.createElement("textarea");
      input.value = text;
      input.setAttribute("readonly", "");
      input.style.position = "absolute";
      input.style.left = "-9999px";
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(input);
      return ok;
    };

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (!fallbackCopy(url)) {
        throw new Error("copy-not-supported");
      }
      setCopiedId(job.id);
      setTimeout(() => setCopiedId((prev) => (prev === job.id ? null : prev)), 1800);
      showToast("success", "Enlace copiado. Ya puedes compartir la vacante.");
    } catch {
      const copied = fallbackCopy(url);
      if (copied) {
        setCopiedId(job.id);
        setTimeout(() => setCopiedId((prev) => (prev === job.id ? null : prev)), 1800);
        showToast("success", "Enlace copiado. Ya puedes compartir la vacante.");
      } else {
        showToast("error", "No se pudo copiar el enlace automaticamente.");
      }
    }
  };

  return (
    <div className="space-y-6 w-full max-w-4xl mx-auto">
      <JobBreadcrumbs />
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mis ofertas</h1>
        <Link
          href="/dashboard/empresa/empleos/nuevo"
          className="btn-secondary flex items-center gap-1 text-sm"
        >
          <Plus size={16} /> Nueva oferta
        </Link>
      </header>

      {loading ? (
        <div className="opacity-70 text-sm w-full">Cargando ofertas…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-foregroundLigth/10 p-6 text-sm opacity-80">
          Aún no has publicado ofertas.{" "}
          <Link
            href="/dashboard/empresa/empleos/nuevo"
            className="underline text-ancla"
          >
            Crear la primera
          </Link>
          .
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((job) => (
              <li
                key={job.id}
                className="rounded-lg border border-foregroundLigth/10 p-4 hover:border-foregroundLigth/40 hover:bg-backgroundLigth/60 transition"
              >
                <div className="flex items-center flex-col md:flex-row justify-between gap-4">
                  <div className="min-w-0 w-full">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/empresa/empleos/${job.id}`}
                        className="font-semibold hover:underline truncate md:max-w-5/6 max-w-2/3"
                      >
                        {job.title}
                      </Link>
                      <Badge
                        variant={
                          job.visibilityStatus === "OPEN"
                            ? "success"
                            : "warning"
                        }
                      />
                    </div>
                    <div className="mt-1 text-xs opacity-70">
                      {job.location?.city ?? "—"}{" "}
                      {job.location?.countryCode ?? ""}
                      {" · "}
                      {job.employmentType ?? "—"}
                      {" · "}
                      Postulaciones: {job.applicationsCount ?? 0}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-start gap-2">
                    <Link
                      href={`/empleos/${job.slug}`}
                      className="btn-thirdary bg-background text-xs group/watch"
                    >
                      <EyeIcon
                        size={14}
                        className="text-ancla/70 mr-1 group-hover/watch:text-ancla transition-all duration-200"
                      />
                      Ver
                    </Link>
                    <button
                      onClick={() => onCopyLink(job)}
                      className="btn-thirdary bg-background text-xs group/copy hvTr"
                      title="Copiar enlace publico"
                    >
                      {copiedId === job.id ? (
                        <Check
                          size={14}
                          className="text-confirm/80 group-hover/copy:text-confirm mr-1 transition-all duration-200"
                        />
                      ) : (
                        <Copy
                          size={14}
                          className="text-ancla/70 group-hover/copy:text-ancla mr-1 transition-all duration-200"
                        />
                      )}
                      {copiedId === job.id ? "Copiado" : "Copiar link"}
                    </button>

                    <Link
                      href={`/dashboard/empresa/empleos/${job.id}/editar`}
                      className="btn-thirdary bg-background text-xs group/edit"
                    >
                      <SquarePen
                        size={14}
                        className="text-ancla/70 mr-1 group-hover/edit:text-ancla transition-all duration-200"
                      />
                      Editar
                    </Link>
                    <button
                      onClick={() => toggleStatus(job)}
                      className="btn-thirdary bg-background text-xs group/close hvTr"
                    >
                      {job.visibilityStatus === "OPEN" ? (
                        <Pause
                          size={14}
                          className={`text-advertencia/80 group-hover/close:text-advertencia mr-1 transition-all duration-200`}
                        />
                      ) : (
                        <Play
                          size={14}
                          className={`text-confirm/70 group-hover/close:text-confirm mr-1 transition-all duration-200`}
                        />
                      )}

                      {job.visibilityStatus === "OPEN" ? "Pausar" : "Reanudar"}
                    </button>

                    {/* 👇 NUEVO: botón eliminar */}
                    <button
                      onClick={() => onDelete(job)}
                      disabled={deletingId === job.id}
                      className="btn-delete group/delete text-xs hvTr"
                      title="Eliminar oferta"
                    >
                      <Trash
                        size={14}
                        className="text-cancelado/70 group-hover/delete:text-cancelado transition-all duration-200"
                      />
                      {deletingId === job.id ? "Eliminando…" : ""}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {hasMore && (
            <div className="pt-2">
              <button
                onClick={loadMore}
                disabled={moreLoading}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/10 transition disabled:opacity-50"
              >
                {moreLoading ? "Cargando…" : "Cargar más"}
              </button>
            </div>
          )}
        </>
      )}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50">
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm shadow-lg transition-all duration-300 ${
              toast.type === "success"
                ? "border-confirm/40 bg-background text-foreground"
                : "border-cancelado/50 bg-background text-foreground"
            }`}
            role="status"
            aria-live="polite"
          >
            {toast.type === "success" ? (
              <Check size={14} className="text-confirm" />
            ) : (
              <CircleSlash size={14} className="text-cancelado" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
