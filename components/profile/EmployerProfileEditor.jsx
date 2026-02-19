"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/clientApp";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useAuthStore } from "@/store/useAuthStore";
import { SectionCard } from "@/components/ui/SectionCard";
import ChipInput from "@/components/ui/ChipInput";
import ListEditor from "@/components/ui/ListEditor";

export default function EmployerProfileEditor() {
  const { user } = useAuthStore();
  const uid = user?.uid;

  const pubRef = uid ? doc(db, "empleadores_publico", uid) : null;
  const prvRef = uid ? doc(db, "empleadores_privado", uid) : null;

  const [pub, setPub] = useState(null);
  const [prv, setPrv] = useState(null);
  const [savingPub, setSavingPub] = useState(false);
  const [savingPrv, setSavingPrv] = useState(false);

  useEffect(() => {
    if (!uid) return;
    (async () => {
      const [a, b] = await Promise.all([getDoc(pubRef), getDoc(prvRef)]);
      setPub(a.exists() ? a.data() : {});
      setPrv(b.exists() ? b.data() : {});
    })();
  }, [uid]);

  const saveProfile = async () => {
    setSavingPub(true);
    setSavingPrv(true);
    try {
      await Promise.all([
        setDoc(
          pubRef,
          { ...pub, updatedAt: serverTimestamp() },
          { merge: true }
        ),
        setDoc(
          prvRef,
          { ...prv, updatedAt: serverTimestamp() },
          { merge: true }
        ),
      ]);
    } finally {
      setSavingPub(false);
      setSavingPrv(false);
    }
  };

  if (!pub || !prv) return null;

  const setPubField = (k, v) => setPub((s) => ({ ...s, [k]: v }));
  const setPrvField = (k, v) => setPrv((s) => ({ ...s, [k]: v }));

  const HQ = pub.headquarters ?? {};
  const setHQ = (k, v) => setPubField("headquarters", { ...HQ, [k]: v });

  const ECR = pub.employeeCountRange ?? { start: null, end: null };
  const setECR = (k, v) =>
    setPubField("employeeCountRange", { ...ECR, [k]: v });

  const founded = pub.foundedOn ?? { year: null, month: null, day: null };
  const setFounded = (k, v) => setPubField("foundedOn", { ...founded, [k]: v });

  return (
    <div className="text-foreground">
      <div className="max-w-4xl mx-auto p-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 lg:items-stretch">
          {/* ==== INFORMACIÓN BÁSICA ==== */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            <SectionCard hFull title="Información básica">
              <div className="flex flex-col gap-4 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  <Field
                    label="Nombre (localizedName)"
                    value={pub.localizedName}
                    onChange={(v) => setPubField("localizedName", v)}
                  />
                  <Field
                    label="Vanity (vanityName)"
                    value={pub.vanityName}
                    onChange={(v) => setPubField("vanityName", v)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  <Field
                    label="Website URL"
                    value={pub.websiteUrl}
                    onChange={(v) => setPubField("websiteUrl", v)}
                  />
                  <Field
                    label="Logo URL"
                    value={pub.logoUrl}
                    onChange={(v) => setPubField("logoUrl", v)}
                  />
                </div>

                <Select
                  label="Tipo (organizationType)"
                  value={pub.organizationType || "COMPANY"}
                  onChange={(v) => setPubField("organizationType", v)}
                  options={["COMPANY", "NON_PROFIT", "EDUCATIONAL_INSTITUTION"]}
                />

                <TextArea
                  label="Descripción"
                  value={pub.description}
                  onChange={(v) => setPubField("description", v)}
                />
              </div>
            </SectionCard>

            <SectionCard hFull title="Sectores e industrias">
              <div className="space-y-4 w-full">
                <ChipInput
                  label="Industrias"
                  value={pub.industries || []}
                  onChange={(arr) => setPubField("industries", arr)}
                />
                <ChipInput
                  label="Especialidades"
                  value={pub.specialties || []}
                  onChange={(arr) => setPubField("specialties", arr)}
                />
              </div>
            </SectionCard>
          </div>

          {/* ==== INFORMACIÓN DE LA EMPRESA ==== */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            <SectionCard hFull title="Datos de la empresa">
              <div className="space-y-4 w-full">
                <div className="w-full">
                  <h4 className="font-medium mb-3">Rango de empleados</h4>
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <NumberField
                      label="Desde"
                      value={ECR.start}
                      onChange={(v) => setECR("start", toNum(v))}
                    />
                    <NumberField
                      label="Hasta"
                      value={ECR.end}
                      onChange={(v) => setECR("end", toNum(v))}
                    />
                  </div>
                </div>

                <div className="w-full">
                  <h4 className="font-medium mb-3">Fecha de fundación</h4>
                  <div className="grid grid-cols-3 gap-3 w-full">
                    <NumberField
                      label="Año"
                      value={founded.year}
                      onChange={(v) => setFounded("year", toNum(v))}
                    />
                    <NumberField
                      label="Mes"
                      value={founded.month}
                      onChange={(v) => setFounded("month", toNum(v))}
                    />
                    <NumberField
                      label="Día"
                      value={founded.day}
                      onChange={(v) => setFounded("day", toNum(v))}
                    />
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard hFull title="Otra Información">
              <div className="space-y-4 w-full">
                <ChipInput
                  label="Emails de contacto"
                  value={prv.contactEmails || []}
                  onChange={(arr) => setPrvField("contactEmails", arr)}
                />
                <ChipInput
                  label="Teléfonos"
                  value={prv.phoneNumbers || []}
                  onChange={(arr) => setPrvField("phoneNumbers", arr)}
                />
                <TextArea
                  label="Información de facturación"
                  value={prv.billingInfo}
                  onChange={(v) => setPrvField("billingInfo", v)}
                />
              </div>
            </SectionCard>
          </div>
        </div>

        {/* ==== UBICACIONES ==== */}
        <div className="w-full my-6">
          <SectionCard title="Sede principal">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
              <Field
                label="Dirección 1"
                value={HQ.line1}
                onChange={(v) => setHQ("line1", v)}
              />
              <Field
                label="Dirección 2"
                value={HQ.line2}
                onChange={(v) => setHQ("line2", v)}
              />
              <Field
                label="Ciudad"
                value={HQ.city}
                onChange={(v) => setHQ("city", v)}
              />
              <Field
                label="Región (geographicArea)"
                value={HQ.geographicArea}
                onChange={(v) => setHQ("geographicArea", v)}
              />
              <Field
                label="Código postal"
                value={HQ.postalCode}
                onChange={(v) => setHQ("postalCode", v)}
              />
              <Field
                label="País (ISO)"
                value={HQ.country}
                onChange={(v) => setHQ("country", v)}
              />
            </div>
          </SectionCard>
        </div>

        {/* ==== OTRAS UBICACIONES ==== */}
        <div className="w-full my-6">
          <SectionCard title="Otras ubicaciones">
            <ListEditor
              patchKey="locations"
              savePublic={(patch) => savePublic(patch)}
              savingPub={savingPub}
              items={pub.locations || []}
              onChange={(arr) => setPubField("locations", arr)}
              fields={[
                { name: "line1", label: "Dirección 1" },
                { name: "city", label: "Ciudad" },
                { name: "geographicArea", label: "Región" },
                { name: "postalCode", label: "Código postal" },
                { name: "country", label: "País (ISO)" },
              ]}
              blank={() => ({
                line1: "",
                city: "",
                geographicArea: "",
                postalCode: "",
                country: "",
              })}
            />
          </SectionCard>
        </div>

        {/* ==== BOTONES DE GUARDADO ==== */}
        <div className="w-full my-6 flex gap-4 justify-end">
          <button
            onClick={saveProfile}
            className="px-6 py-2 bg-foreground text-background rounded-lg hover:opacity-90 transition disabled:opacity-50"
            disabled={savingPub || savingPrv}
          >
            {savingPub || savingPrv ? "Guardando perfil..." : "Guardar perfil"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =================== UI =================== */

function Field({ label, value, onChange, placeholder, name }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <input
        className="input-dashboard w-full"
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        name={name || ""}
      />
    </div>
  );
}

function NumberField({ label, value, onChange }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <input
        type="number"
        className="input-dashboard w-full"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function TextArea({ label, value, onChange }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <textarea
        rows={5}
        className="input-dashboard w-full"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <select
        className="input-dashboard w-full"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>
    </div>
  );
}

const toNum = (v) => (v === "" ? null : Number(v));
