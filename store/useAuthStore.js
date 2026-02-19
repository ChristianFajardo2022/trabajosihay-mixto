// stores/useAuthStore.js
import { create } from "zustand";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase/clientApp";
import { ensureRoleCollections } from "@/lib/firestore/seedRoleDocs";
import { cacheProfileImagesAfterSignup } from "@/lib/storage/cacheProfiles";
import { backfillCacheIfNeeded } from "@/lib/storage/cacheProfiles";
import { uploadCvToStorage } from "@/lib/storage/uploadCv";
import { normalizeFirebaseError } from "@/lib/errors/firebaseErrors";

// helpers
const nonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;
const splitSkills = (sk) => {
  if (!sk) return [];
  const raw = Array.isArray(sk) ? sk : [sk];
  return raw
    .flatMap((x) => String(x).split(/[,\|;·]/g))
    .map((s) => s.trim())
    .filter(Boolean);
};

const hasAnyPosition = (arr) =>
  Array.isArray(arr) &&
  arr.some(
    (p) =>
      nonEmptyStr(p?.title) ||
      nonEmptyStr(p?.companyName) ||
      nonEmptyStr(p?.company) ||
      nonEmptyStr(p?.description)
  );

const hasAnyEducation = (arr) =>
  Array.isArray(arr) &&
  arr.some(
    (ed) =>
      nonEmptyStr(ed?.schoolName) ||
      nonEmptyStr(ed?.degreeName) ||
      nonEmptyStr(ed?.degree) ||
      nonEmptyStr(ed?.fieldOfStudy)
  );

const hasAnyCertification = (arr) =>
  Array.isArray(arr) &&
  arr.some((c) => nonEmptyStr(c?.name) || nonEmptyStr(c?.licenseNumber));

const checkCandidateCV = async (uid) => {
  if (!uid) return { complete: false, missing: ["uid"], publicProfile: null };

  const snap = await getDoc(doc(db, "candidatos_publico", uid));
  if (!snap.exists())
    return { complete: false, missing: ["publicProfile"], publicProfile: null };

  const p = snap.data();
  const missing = [];

  if (!nonEmptyStr(p?.profilePictureUrl)) missing.push("profilePictureUrl");
  if (!nonEmptyStr(p?.localizedHeadline ?? p?.headline))
    missing.push("headline");
  if (!nonEmptyStr(p?.summary)) missing.push("summary");

  const loc = p?.location ?? {};
  const hasCity = nonEmptyStr(loc?.city);
  const hasCountry = nonEmptyStr(loc?.country);
  const hasGeo = nonEmptyStr(loc?.geographicArea);
  if (!(hasCity && (hasCountry || hasGeo))) missing.push("location");

  if (!hasAnyPosition(p?.positions)) missing.push("positions");
  if (!hasAnyEducation(p?.educations)) missing.push("educations");
  if (!hasAnyCertification(p?.certifications)) missing.push("certifications");

  const skills = splitSkills(p?.skills);
  if (skills.length === 0) missing.push("skills");

  if (missing.length > 0 && !nonEmptyStr(p?.cvUrl)) {
    return {
      complete: false,
      missing,
      publicProfile: p,
    };
  }
  return {
    complete: true,
    missing: [],
    publicProfile: p,
  };
};

const getUserProfile = async (userAuth, opts = { require: false }) => {
  if (!userAuth) return null;
  const ref = doc(db, "users", userAuth.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    if (opts.require) {
      throw new Error("No se encontró el perfil en Firestore (users).");
    }
    return null;
  }
  return snap.data();
};

const ensureUserDocSkeleton = async (userAuth) => {
  if (!userAuth) return;
  const ref = doc(db, "users", userAuth.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const { displayName, email, photoURL, uid, providerData } = userAuth;
    try {
      await setDoc(
        ref,
        {
          uid,
          displayName: displayName ?? null,
          email: email ?? null,
          photoURL: photoURL ?? null,
          provider: providerData?.[0]?.providerId ?? null,
          createdAt: serverTimestamp(),
          role: null,
        },
        { merge: true }
      );
    } catch (e) {
      console.error("[ensureUserDocSkeleton] fallo:", e);
      throw e;
    }
  }
};

const updateUserRole = async (uid, role) => {
  if (!uid) throw new Error("Usuario inválido.");
  if (!role) throw new Error("Rol inválido.");

  const ref = doc(db, "users", uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Perfil no encontrado.");

    const data = snap.data();
    if (data?.role) {
      throw new Error("El rol ya está definido y no se puede cambiar.");
    }
    tx.update(ref, { role });
  });

  const snap = await getDoc(ref);
  return snap.data();
};

const getFullUserProfile = async (uid) => {
  if (!uid) return null;

  const userRef = doc(db, "users", uid);
  const publicRef = doc(db, "candidatos_publico", uid);

  const [userSnap, publicSnap] = await Promise.all([
    getDoc(userRef),
    getDoc(publicRef),
  ]);

  if (!userSnap.exists()) return null;

  return {
    ...userSnap.data(),
    publicProfile: publicSnap.exists() ? publicSnap.data() : null,
  };
};

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: true,
  opInProgress: false,
  lastAuthError: null,
  resetSent: false,

  setAuthError: (err, fallback = "Ocurrió un error") =>
    set({
      lastAuthError:
        typeof err === "string"
          ? err
          : err?.message ||
            (typeof err === "object" ? JSON.stringify(err) : fallback),
    }),
  clearAuthError: () => set({ lastAuthError: null }),

  cvStatus: {
    checked: false,
    complete: false,
    missing: [],
    publicProfile: null,
    lastCheckedAt: null,
  },

  refreshCVStatus: async () => {
    const uid = get().user?.uid;
    if (!uid) {
      set({
        cvStatus: {
          checked: true,
          complete: false,
          missing: ["auth"],
          publicProfile: null,
          lastCheckedAt: Date.now(),
        },
      });
      return { complete: false, missing: ["auth"] };
    }
    const res = await checkCandidateCV(uid);
    set({
      cvStatus: {
        checked: true,
        complete: res.complete,
        missing: res.missing,
        publicProfile: res.publicProfile,
        lastCheckedAt: Date.now(),
      },
    });
    return res;
  },

  hasMinimalCV: () => get().cvStatus.complete === true,

  handlePasswordReset: async (email) => {
    set({ loading: true, opInProgress: true, lastAuthError: null });
    try {
      if (!email) {
        throw new Error(
          "Ingresa un correo válido para recuperar la contraseña."
        );
      }

      await sendPasswordResetEmail(auth, email);
      set({ resetSent: true, lastAuthError: null });
      alert("Te hemos enviado un correo para restablecer tu contraseña.");
    } catch (error) {
      set({ lastAuthError: error.message, resetSent: false });
      alert("Error al enviar el correo de recuperación");
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  login: async (email, password) => {
    set({ loading: true, opInProgress: true });
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = credential.user;

      await ensureUserDocSkeleton(user);
      let profile = await getUserProfile(user);

      if (!profile || !profile.role) {
        await setDoc(
          doc(db, "users", user.uid),
          { role: "candidato" },
          { merge: true }
        );
        await ensureRoleCollections(user.uid, "candidato", {
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        });
        profile = await getUserProfile(user, { require: true });
      }

      const needsRole = !profile?.role;
      set({ user, profile: { ...profile, needsRole } });
      await get().refreshCVStatus();

      return { needsRole };
    } catch (e) {
      console.error("[LOGIN] Error completo:", e); // ⭐ DEBUG
      console.error("[LOGIN] Código:", e.code); // ⭐ DEBUG

      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(
            e,
            "Credencial inválida. Verifica correo y contraseña."
          )
        : { message: e?.message || "Error en el inicio de sesión." };

      console.error("[LOGIN] Error normalizado:", norm); // ⭐ DEBUG
      set({ lastAuthError: norm.message });
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  signInWithGoogle: async () => {
    set({ loading: true, opInProgress: true });
    let user = null; // Para eliminar si falla

    try {
      const provider = new GoogleAuthProvider();
      provider.addScope("profile");
      provider.addScope("email");

      const credential = await signInWithPopup(auth, provider);
      user = credential.user; // ⭐ Guardar para limpiar si falla

      // 🔍 VERIFICAR que el usuario YA existe en Firestore
      const profile = await getUserProfile(user);

      if (!profile) {
        // ❌ Usuario NO existe en Firestore - debe ir a registrarse
        throw new Error(
          "No tienes una cuenta registrada. Por favor, regístrate primero."
        );
      }

      if (!profile.role) {
        // ⚠️ Usuario existe pero sin rol asignado
        set({
          user,
          profile: { ...profile, needsRole: true },
        });
        return { needsRole: true };
      }

      // ✅ Usuario EXISTE y tiene ROL - proceder normalmente
      set({
        user,
        profile: { ...profile, needsRole: false },
      });

      if (profile.role === "candidato") {
        const pub = await getDoc(doc(db, "candidatos_publico", user.uid));
        const currentPublicUrl = pub.exists()
          ? pub.data().profilePictureUrl
          : "";
        await backfillCacheIfNeeded({
          uid: user.uid,
          role: "candidato",
          currentPublicUrl,
          userPhotoURL: user.photoURL,
        });
      } else if (profile.role === "empleador") {
        const pub = await getDoc(doc(db, "empleadores_publico", user.uid));
        const currentPublicUrl = pub.exists() ? pub.data().logoUrl : "";
        await backfillCacheIfNeeded({
          uid: user.uid,
          role: "empleador",
          currentPublicUrl,
          userPhotoURL: user.photoURL,
        });
      }

      await get().refreshCVStatus();
      return { ok: true, needsRole: false };
    } catch (e) {
      // 🔥 IMPORTANTE: Si llegó a crear el usuario en Auth pero no existe en Firestore, eliminarlo
      if (user) {
        try {
          const response = await fetch("/api/delete-unverified-user", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: user.uid }),
          });

          if (response.ok) {
            console.log("[GOOGLE LOGIN] Ok");
          } else {
            console.error(
              "[GOOGLE LOGIN] Error en respuesta:",
              await response.json()
            );
          }
        } catch (deleteError) {
          console.error("[GOOGLE LOGIN] Error", deleteError);
        }
      }

      // ⭐ Priorizar el mensaje de error personalizado si existe
      let errorMessage = e?.message;

      // Si es un error personalizado (contiene "No tienes una cuenta"), usar ese directamente
      if (errorMessage && errorMessage.includes("cuenta registrada")) {
        set({ lastAuthError: errorMessage });
        console.error(
          "[GOOGLE LOGIN] Error personalizado guardado:",
          errorMessage
        );
        return {
          ok: false,
          error: errorMessage,
          code: e.code || "custom_error",
        };
      }

      // Si no, normalizar con Firebase
      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(
            e,
            "No pudimos iniciar con Google. ¿Ya tienes cuenta?"
          )
        : { message: e?.message || "No pudimos iniciar con Google." };

      console.error("[GOOGLE LOGIN] Error normalizado:", norm);
      set({ lastAuthError: norm.message });
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  signup: async (email, password, role, profileDraft = {}, options = {}) => {
    set({ loading: true, opInProgress: true });
    try {
      // Validación de datos
      if (!role) throw new Error("Selecciona un rol para continuar.");
      if (!profileDraft?.fullName) throw new Error("Falta tu nombre completo.");
      if (!profileDraft?.headline) throw new Error("Falta tu cargo actual.");

      // Crear usuario en Firebase
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = credential.user;

      // Subir CV si llegó
      let cvMeta = { url: null, path: null };

      // En la función signup, modifica la parte del CV:
      if (options.cvFile) {
        // Subir archivo al almacenamiento
        cvMeta = await uploadCvToStorage(user.uid, options.cvFile);

        // Enviar el PDF al endpoint de Next.js de forma asíncrona
        const formData = new FormData();
        formData.append("data", options.cvFile);
        formData.append("userId", user.uid);

        // No esperar la respuesta del procesamiento
        fetch("/api/cv-extract", {
          method: "POST",
          body: formData,
        })
          .then(async (response) => {
            if (!response.ok) {
              const errorData = await response.json();
              console.error("Error al iniciar procesamiento:", errorData);
              return;
            }
            const data = await response.json();
            console.log("✅ Procesamiento de PDF iniciado:", data);
          })
          .catch((error) => {
            console.error("Error de conexión al enviar PDF:", error);
            // No afecta el flujo principal del registro
          });
      }

      // Crear o actualizar documento de usuario en Firestore
      const ref = doc(db, "users", user.uid);
      const snapBefore = await getDoc(ref);
      await setDoc(
        ref,
        {
          uid: user.uid,
          displayName: profileDraft.fullName ?? user.displayName ?? null,
          email: user.email ?? email ?? null,
          photoURL: user.photoURL ?? null,
          role,
          provider: "password",
          ...(snapBefore.exists() ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      );

      // Colecciones específicas por rol
      await ensureRoleCollections(
        user.uid,
        role,
        {
          displayName: profileDraft.fullName,
          email: user.email ?? email,
          photoURL: user.photoURL,
        },
        {
          firstName: profileDraft.firstName,
          lastName: profileDraft.lastName,
          headline: profileDraft.headline,
          phone: profileDraft.phone,
          linkedinUrl: profileDraft.linkedinUrl,
          cvUrl: cvMeta.url,
          cvPath: cvMeta.path,
        }
      );

      // Guardar foto después de registrar
      await cacheProfileImagesAfterSignup({
        uid: user.uid,
        role,
        remotePhotoURL: user.photoURL,
      });

      // Obtener y guardar el perfil del usuario
      const profile = await getUserProfile(user, { require: true });
      set({
        user,
        profile: { ...profile, needsRole: !profile?.role },
      });

      // Actualizar estado de CV
      await get().refreshCVStatus();

      return { ok: true };
    } catch (e) {
      // Manejo de errores
      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(
            e,
            "Surgió un problema en el registro, intenta de nuevo."
          )
        : {
            message:
              e?.message ||
              "Surgió un problema en el registro, intenta de nuevo.",
          };

      set({ lastAuthError: norm.message }); // Guarda solo el texto del error
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  /**
   * REGISTRO con Google — FIRMA NUEVA
   * signupWithGoogle(role, profileDraft = {}, options = { cvFile })
   */
  signupWithGoogle: async (role, profileDraft = {}, options = {}) => {
    set({ loading: true, opInProgress: true });
    let user = null; // Para saber si necesita limpiar en caso de error

    try {
      if (!role)
        throw new Error("El rol es requerido para el registro con Google.");
      if (!profileDraft?.fullName) throw new Error("Falta tu nombre completo.");
      if (!profileDraft?.headline) throw new Error("Falta tu cargo actual.");

      const provider = new GoogleAuthProvider();
      provider.addScope("profile");
      provider.addScope("email");
      provider.setCustomParameters({ prompt: "select_account" });

      const credential = await signInWithPopup(auth, provider);
      user = credential.user; // ⭐ Guardar para limpiar si falla

      // 🔍 VERIFICAR si el usuario YA EXISTE
      const existingProfile = await getUserProfile(user);

      if (existingProfile) {
        // ❌ Usuario ya existe - no puede registrarse de nuevo
        throw new Error(
          "Esta cuenta de Google ya está registrada. Inicia sesión en su lugar."
        );
      }

      // ✅ Nuevo usuario - crear perfil
      let cvMeta = { url: null, path: null };

      if (options.cvFile) {
        cvMeta = await uploadCvToStorage(user.uid, options.cvFile);

        const formData = new FormData();
        formData.append("data", options.cvFile);
        formData.append("userId", user.uid);

        fetch("/api/cv-extract", {
          method: "POST",
          body: formData,
        })
          .then(async (response) => {
            if (!response.ok) {
              const errorData = await response.json();
              console.error("Error al iniciar procesamiento:", errorData);
              return;
            }
            console.log("✅ Procesamiento de PDF iniciado para usuario Google");
          })
          .catch((error) => {
            console.error("Error de conexión al enviar PDF:", error);
          });
      }

      // Crear documento de usuario
      const ref = doc(db, "users", user.uid);
      await setDoc(
        ref,
        {
          uid: user.uid,
          displayName: profileDraft.fullName ?? user.displayName ?? null,
          email: user.email ?? profileDraft.email ?? null,
          photoURL: user.photoURL ?? null,
          role,
          provider: "google",
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Crear colecciones por rol
      await ensureRoleCollections(
        user.uid,
        role,
        {
          displayName: profileDraft.fullName ?? user.displayName,
          email: user.email ?? profileDraft.email ?? null,
          photoURL: user.photoURL,
        },
        {
          firstName: profileDraft.firstName,
          lastName: profileDraft.lastName,
          headline: profileDraft.headline,
          phone: profileDraft.phone,
          linkedinUrl: profileDraft.linkedinUrl,
          cvUrl: cvMeta.url,
          cvPath: cvMeta.path,
        }
      );

      // Cachear imágenes
      await cacheProfileImagesAfterSignup({
        uid: user.uid,
        role,
        remotePhotoURL: user.photoURL,
      });

      const profile = await getUserProfile(user);
      set({ user, profile: { ...profile, needsRole: false } });

      await get().refreshCVStatus();
      return { ok: true };
    } catch (e) {
      // 🔥 IMPORTANTE: Si llegó a crear el usuario en Auth, eliminarlo via API
      if (user) {
        try {
          const response = await fetch("/api/delete-unverified-user", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: user.uid }),
          });

          if (response.ok) {
            console.log("[SIGNUP GOOGLE] Ok");
          } else {
            console.error(
              "[SIGNUP GOOGLE] Error en respuesta:",
              await response.json()
            );
          }
        } catch (deleteError) {
          console.error("[SIGNUP GOOGLE] Error", deleteError);
        }
      }

      // ⭐ Priorizar el mensaje de error personalizado si existe
      let errorMessage = e?.message;

      // Si es un error personalizado (contiene "ya está registrada" o "requerido"), usar ese directamente
      if (
        errorMessage &&
        (errorMessage.includes("registrada") ||
          errorMessage.includes("requerido") ||
          errorMessage.includes("Falta"))
      ) {
        set({ lastAuthError: errorMessage });
        console.error(
          "[SIGNUP GOOGLE] Error personalizado guardado:",
          errorMessage
        );
        return {
          ok: false,
          error: errorMessage,
          code: e.code || "custom_error",
        };
      }

      // Si no, normalizar con Firebase
      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(
            e,
            "Error en el registro con Google. Intenta de nuevo."
          )
        : {
            message:
              e?.message ||
              "Error en el registro con Google. Intenta de nuevo.",
          };

      console.error("[SIGNUP GOOGLE] Error normalizado:", norm);
      set({ lastAuthError: norm.message });
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  completeRole: async (role) => {
    set({ loading: true, opInProgress: true });
    try {
      const uid = get().user?.uid;
      if (!uid) throw new Error("No hay usuario autenticado.");

      const updated = await updateUserRole(uid, role);

      const u = get().user;
      await ensureRoleCollections(uid, role, {
        displayName: u?.displayName ?? null,
        email: u?.email ?? null,
        photoURL: u?.photoURL ?? null,
      });
      await cacheProfileImagesAfterSignup({
        uid,
        role,
        remotePhotoURL: get().user?.photoURL || null,
      });

      set({ profile: { ...updated, needsRole: false } });
      return updated;
    } catch (e) {
      console.error("[COMPLETE ROLE] Error completo:", e); // ⭐ DEBUG

      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(e, "No se pudo hacer esto. Intenta de nuevo.")
        : { message: e?.message || "No se pudo hacer esto. Intenta de nuevo." };

      console.error("[COMPLETE ROLE] Error normalizado:", norm); // ⭐ DEBUG
      set({ lastAuthError: norm.message });
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await signOut(auth);
      set({ user: null, profile: null });
    } catch (e) {
      console.error("[LOGOUT] Error completo:", e); // ⭐ DEBUG

      const norm = normalizeFirebaseError
        ? normalizeFirebaseError(
            e,
            "No pudimos cerrar sesión. Intenta de nuevo."
          )
        : {
            message:
              e?.message || "No pudimos cerrar sesión. Intenta de nuevo.",
          };

      console.error("[LOGOUT] Error normalizado:", norm); // ⭐ DEBUG
      set({ lastAuthError: norm.message });
      return { ok: false, error: norm.message, code: norm.code };
    } finally {
      set({ loading: false, opInProgress: false });
    }
  },

  listen: () => {
    return onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        const fullProfile = await getFullUserProfile(userAuth.uid);
        set({ user: userAuth, profile: fullProfile, loading: false });

        get().refreshCVStatus();
      } else {
        set({ user: null, profile: null, loading: false });
      }
    });
  },

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setProfile: (profile) => set({ profile }),
  setOpInProgress: (v) => set({ opInProgress: v }),
}));

onAuthStateChanged(auth, async (userAuth) => {
  try {
    if (userAuth) {
      const p = await getUserProfile(userAuth);
      const needsRole = !p?.role;

      useAuthStore.getState().setUser(userAuth);
      if (p) {
        useAuthStore.getState().setProfile({ ...p, needsRole });
      } else {
        useAuthStore.getState().setProfile({ role: null, needsRole });
      }
    } else {
      useAuthStore.getState().setUser(null);
      useAuthStore.getState().setProfile(null);
    }
  } catch (e) {
    console.error("onAuthStateChanged error:", e);
    useAuthStore.getState().setProfile({ role: null, needsRole: true });
  } finally {
    const { opInProgress } = useAuthStore.getState();
    if (!opInProgress) {
      useAuthStore.getState().setLoading(false);
    }
  }
});
