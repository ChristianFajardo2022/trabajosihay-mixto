"use client";

import { useParams } from "next/navigation";
import CandidatePublicProfile from "@/components/profile/CandidatePublicProfile";

export default function CandidateProfilePage() {
  const params = useParams();
  const slug = params?.slug;

  return <CandidatePublicProfile slug={slug} />;
}