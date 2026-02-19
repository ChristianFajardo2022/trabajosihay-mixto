import { 
  collection, 
  getDocs, 
  doc, 
  deleteDoc, 
  query, 
  where,
  writeBatch,
  updateDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";

/**
 * Obtiene todos los candidatos
 */
export const getAllCandidatos = async () => {
  try {
    const usersQuery = query(
      collection(db, "users"),
      where("role", "==", "candidato")
    );
    const usersSnapshot = await getDocs(usersQuery);
    
    const candidatos = [];
    for (const userDoc of usersSnapshot.docs) {
      const userData = { id: userDoc.id, ...userDoc.data() };
      
      // Obtener datos públicos
      try {
        const publicDoc = await getDocs(
          query(collection(db, "candidatos_publico"), where("uid", "==", userData.uid))
        );
        const publicData = publicDoc.docs[0]?.data() || {};
        
        candidatos.push({
          ...userData,
          publicProfile: publicData,
          type: 'candidato'
        });
      } catch (error) {
        console.error(`Error getting public data for ${userData.uid}:`, error);
        candidatos.push({ ...userData, publicProfile: {}, type: 'candidato' });
      }
    }
    
    return { ok: true, data: candidatos };
  } catch (error) {
    console.error("Error getting candidatos:", error);
    return { ok: false, error: error.message };
  }
};

/**
 * Obtiene todos los empleadores
 */
export const getAllEmpleadores = async () => {
  try {
    const usersQuery = query(
      collection(db, "users"),
      where("role", "==", "empleador")
    );
    const usersSnapshot = await getDocs(usersQuery);
    
    const empleadores = [];
    for (const userDoc of usersSnapshot.docs) {
      const userData = { id: userDoc.id, ...userDoc.data() };
      
      // Obtener datos públicos
      try {
        const publicDoc = await getDocs(
          query(collection(db, "empleadores_publico"), where("uid", "==", userData.uid))
        );
        const publicData = publicDoc.docs[0]?.data() || {};
        
        empleadores.push({
          ...userData,
          publicProfile: publicData,
          type: 'empleador'
        });
      } catch (error) {
        console.error(`Error getting public data for ${userData.uid}:`, error);
        empleadores.push({ ...userData, publicProfile: {}, type: 'empleador' });
      }
    }
    
    return { ok: true, data: empleadores };
  } catch (error) {
    console.error("Error getting empleadores:", error);
    return { ok: false, error: error.message };
  }
};

/**
 * Bloquea o desbloquea un usuario
 */
export const toggleUserBlock = async (uid, disabled) => {
  try {
    // 1. Actualizar en Firebase Authentication
    const authResponse = await fetch('/api/admin/users', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ uid, disabled }),
    });
    
    if (!authResponse.ok) {
      const authError = await authResponse.json();
      console.warn("Error updating auth:", authError.error);
      // Continuar con Firestore aunque falle Auth
    }
    
    // 2. Actualizar en la colección users
    const usersQuery = query(collection(db, "users"), where("uid", "==", uid));
    const usersSnapshot = await getDocs(usersQuery);
    
    if (usersSnapshot.empty) {
      return { ok: false, error: "Usuario no encontrado" };
    }
    
    const userDoc = usersSnapshot.docs[0];
    await updateDoc(doc(db, "users", userDoc.id), {
      disabled: disabled,
      updatedAt: new Date()
    });
    
    return { ok: true, message: disabled ? "Usuario bloqueado" : "Usuario desbloqueado" };
  } catch (error) {
    console.error("Error toggling user block:", error);
    return { ok: false, error: error.message };
  }
};

/**
 * Elimina completamente un candidato
 */
export const deleteCandidato = async (uid) => {
  try {
    console.log("Starting deletion for candidato UID:", uid);
    const batch = writeBatch(db);
    let deletedCount = 0;
    
    // 1. Eliminar de users (por query)
    const usersQuery = query(collection(db, "users"), where("uid", "==", uid));
    const usersSnapshot = await getDocs(usersQuery);
    console.log("Found users docs:", usersSnapshot.docs.length);
    usersSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 2. Eliminar de candidatos_publico (por query)
    const publicQuery = query(collection(db, "candidatos_publico"), where("uid", "==", uid));
    const publicSnapshot = await getDocs(publicQuery);
    console.log("Found candidatos_publico docs by query:", publicSnapshot.docs.length);
    publicSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 2b. También intentar eliminar por ID directo (si el doc ID es el UID)
    try {
      const directPublicRef = doc(db, "candidatos_publico", uid);
      batch.delete(directPublicRef);
      deletedCount++;
      console.log("Added candidatos_publico direct delete to batch");
    } catch (e) {
      console.log("Could not add direct candidatos_publico delete:", e.message);
    }
    
    // 3. Eliminar de candidatos_privado (por query)
    const privateQuery = query(collection(db, "candidatos_privado"), where("uid", "==", uid));
    const privateSnapshot = await getDocs(privateQuery);
    console.log("Found candidatos_privado docs by query:", privateSnapshot.docs.length);
    privateSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 3b. También intentar eliminar por ID directo (si el doc ID es el UID)
    try {
      const directPrivateRef = doc(db, "candidatos_privado", uid);
      batch.delete(directPrivateRef);
      deletedCount++;
      console.log("Added candidatos_privado direct delete to batch");
    } catch (e) {
      console.log("Could not add direct candidatos_privado delete:", e.message);
    }
    
    // 4. Eliminar aplicaciones
    const applicationsQuery = query(collection(db, "applications"), where("candidatoUid", "==", uid));
    const applicationsSnapshot = await getDocs(applicationsQuery);
    console.log("Found applications docs:", applicationsSnapshot.docs.length);
    applicationsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    console.log("Total documents to delete:", deletedCount);
    
    // Ejecutar todas las eliminaciones de Firestore
    await batch.commit();
    console.log("Batch commit completed");
    
    // 5. Eliminar de Firebase Authentication
    try {
      const authResponse = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uid }),
      });
      
      if (!authResponse.ok) {
        const authError = await authResponse.json();
        console.warn("Error deleting from auth:", authError.error);
        // No fallar si Auth da error, los datos de Firestore ya están eliminados
      }
    } catch (authError) {
      console.warn("Error calling auth delete API:", authError);
    }
    
    return { ok: true, message: `Candidato eliminado completamente (${deletedCount} documentos)` };
  } catch (error) {
    console.error("Error deleting candidato:", error);
    return { ok: false, error: error.message };
  }
};

/**
 * Elimina completamente un empleador
 */
export const deleteEmpleador = async (uid) => {
  try {
    console.log("Starting deletion for empleador UID:", uid);
    const batch = writeBatch(db);
    let deletedCount = 0;
    
    // 1. Eliminar de users (por query)
    const usersQuery = query(collection(db, "users"), where("uid", "==", uid));
    const usersSnapshot = await getDocs(usersQuery);
    console.log("Found users docs:", usersSnapshot.docs.length);
    usersSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 2. Eliminar de empleadores_publico (por query)
    const publicQuery = query(collection(db, "empleadores_publico"), where("uid", "==", uid));
    const publicSnapshot = await getDocs(publicQuery);
    console.log("Found empleadores_publico docs by query:", publicSnapshot.docs.length);
    publicSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 2b. También intentar eliminar por ID directo (si el doc ID es el UID)
    try {
      const directPublicRef = doc(db, "empleadores_publico", uid);
      batch.delete(directPublicRef);
      deletedCount++;
      console.log("Added empleadores_publico direct delete to batch");
    } catch (e) {
      console.log("Could not add direct empleadores_publico delete:", e.message);
    }
    
    // 3. Eliminar de empleadores_privado (por query)
    const privateQuery = query(collection(db, "empleadores_privado"), where("uid", "==", uid));
    const privateSnapshot = await getDocs(privateQuery);
    console.log("Found empleadores_privado docs by query:", privateSnapshot.docs.length);
    privateSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    // 3b. También intentar eliminar por ID directo (si el doc ID es el UID)
    try {
      const directPrivateRef = doc(db, "empleadores_privado", uid);
      batch.delete(directPrivateRef);
      deletedCount++;
      console.log("Added empleadores_privado direct delete to batch");
    } catch (e) {
      console.log("Could not add direct empleadores_privado delete:", e.message);
    }
    
    // 4. Eliminar empleos asociados (opcional, podrías mantenerlos)
    const jobsQuery = query(collection(db, "empleos"), where("empleadorUid", "==", uid));
    const jobsSnapshot = await getDocs(jobsQuery);
    console.log("Found empleos docs:", jobsSnapshot.docs.length);
    jobsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    
    console.log("Total documents to delete:", deletedCount);
    
    // Ejecutar todas las eliminaciones de Firestore
    await batch.commit();
    console.log("Batch commit completed");
    
    // 5. Eliminar de Firebase Authentication
    try {
      const authResponse = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uid }),
      });
      
      if (!authResponse.ok) {
        const authError = await authResponse.json();
        console.warn("Error deleting from auth:", authError.error);
        // No fallar si Auth da error, los datos de Firestore ya están eliminados
      }
    } catch (authError) {
      console.warn("Error calling auth delete API:", authError);
    }
    
    return { ok: true, message: `Empleador eliminado completamente (${deletedCount} documentos)` };
  } catch (error) {
    console.error("Error deleting empleador:", error);
    return { ok: false, error: error.message };
  }
};

/**
 * Elimina un usuario según su tipo
 */
export const deleteUser = async (uid, userType) => {
  if (userType === 'candidato') {
    return await deleteCandidato(uid);
  } else if (userType === 'empleador') {
    return await deleteEmpleador(uid);
  } else {
    return { ok: false, error: "Tipo de usuario no válido" };
  }
};