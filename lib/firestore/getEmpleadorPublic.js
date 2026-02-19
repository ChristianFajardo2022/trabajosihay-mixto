// /lib/firestore/getEmpleadorPublic.js
import { db } from "@/lib/firebase/clientApp";
import { doc, getDoc } from "firebase/firestore";

export async function getEmployerPublic(companyId) {
  const docRef = await getDoc(doc(db, "empleadores_publico", companyId));

  if (!docRef.exists()) return null;

  const data = docRef.data();

  const company = {
    id: docRef.id,
    name: data.localizedName ?? null,
    website: data.websiteUrl ?? null,
    logoUrl: data.logoUrl ?? null,
    description: data.description ?? null,
    location: data.headquarters ?? null,
    industries: data.industries ?? null,
    specialties: data.specialties ?? null,
    foundedOn: data.foundedOn ?? null,
    createdAt: data.createdAt ?? null,
  };

  return company;
}
