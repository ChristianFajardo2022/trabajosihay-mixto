import React from "react";
import { fmtTS } from "@/components/recruiting/utils";
import { SectionCard } from "../ui/SectionCard";

export default function JobHeader({ job, totalApps }) {
  return (
    <SectionCard>
      <div className=" space-y-2 w-full">
        <h1 className="text-xl md:text-2xl font-bold">{job.title}</h1>
        <div className="text-xs md:text-sm opacity-80 space-y-0.5">
          <div>
            Publicado: {fmtTS(job.postedAt)} · Cierra: {fmtTS(job.validThrough)}
          </div>
        </div>
        <div className="mt-1 text-sm">
          <span className="rounded-md bg-white/10 px-3 py-1">
            Postulantes: {totalApps}
          </span>
        </div>
      </div>
    </SectionCard>
  );
}
