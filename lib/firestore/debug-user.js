import { 
  collection, 
  getDocs, 
  doc, 
  deleteDoc, 
  query, 
  where,
  writeBatch,
  updateDoc,
  getDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";

// Función para probar qué documentos existen para un UID específico
export const debugUserDocuments = async (uid) => {
  try {
    console.log("=== DEBUG: Checking documents for UID:", uid);
    
    // 1. Verificar users
    const usersQuery = query(collection(db, "users"), where("uid", "==", uid));
    const usersSnapshot = await getDocs(usersQuery);
    console.log("Users docs found:", usersSnapshot.docs.length);
    usersSnapshot.docs.forEach(doc => {
      console.log("User doc ID:", doc.id, "Data:", doc.data());
    });
    
    // 2. Verificar candidatos_publico
    const publicQuery = query(collection(db, "candidatos_publico"), where("uid", "==", uid));
    const publicSnapshot = await getDocs(publicQuery);
    console.log("Candidatos_publico docs found:", publicSnapshot.docs.length);
    publicSnapshot.docs.forEach(doc => {
      console.log("Public doc ID:", doc.id, "Data:", doc.data());
    });
    
    // 3. Verificar candidatos_privado
    const privateQuery = query(collection(db, "candidatos_privado"), where("uid", "==", uid));
    const privateSnapshot = await getDocs(privateQuery);
    console.log("Candidatos_privado docs found:", privateSnapshot.docs.length);
    privateSnapshot.docs.forEach(doc => {
      console.log("Private doc ID:", doc.id, "Data:", doc.data());
    });
    
    // 4. También verificar si existe directamente el documento con el UID como ID
    try {
      const directPublicDoc = await getDoc(doc(db, "candidatos_publico", uid));
      console.log("Direct candidatos_publico doc exists:", directPublicDoc.exists());
      if (directPublicDoc.exists()) {
        console.log("Direct public doc data:", directPublicDoc.data());
      }
    } catch (e) {
      console.log("Error checking direct public doc:", e.message);
    }
    
    try {
      const directPrivateDoc = await getDoc(doc(db, "candidatos_privado", uid));
      console.log("Direct candidatos_privado doc exists:", directPrivateDoc.exists());
      if (directPrivateDoc.exists()) {
        console.log("Direct private doc data:", directPrivateDoc.data());
      }
    } catch (e) {
      console.log("Error checking direct private doc:", e.message);
    }
    
    return { ok: true };
  } catch (error) {
    console.error("Error in debug:", error);
    return { ok: false, error: error.message };
  }
};