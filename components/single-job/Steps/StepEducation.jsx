// components/single-job/Steps/StepEducation.jsx

"use client";
import { AnimatePresence, motion } from "framer-motion";
import { PlusCircle, Trash2 } from "lucide-react";
import { AccordionSelector } from "@/components/ui/AccordionSelector";
import { errBox, errInput } from "@/lib/utils/helpers/helpers";

export const StepEducation = ({
  register,
  educationFields,
  appendEducation,
  removeEducation,
  certificationFields,
  appendCert,
  removeCert,
  errors,
  setActiveDropDown,
  activeDropDown,
}) => {
  const hasEduErr = (i) => Boolean(errors?.educations?.[i]);
  const hasCertErr = (i) => Boolean(errors?.certifications?.[i]);

  return (
    <div className="w-full overflow-hidden">
      <AccordionSelector
        productName={"Educación"}
        activeDropDown={activeDropDown}
        setActiveDropDown={setActiveDropDown}
        ComponentRender={
          <>
            <section className="space-y-6">
              <AnimatePresence mode="wait">
                {educationFields.map((field, i) => (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    key={field.id}
                    className={errBox(hasEduErr(i))}
                  >
                    {educationFields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEducation(i)}
                        className="absolute top-2 right-2 text-cancelado hover:text-cancelado/80"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <input
                          {...register(`educations.${i}.schoolName`)}
                          className={errInput(
                            Boolean(errors.educations?.[i]?.schoolName)
                          )}
                          placeholder="Nombre de la institución educativa"
                        />
                      </div>
                      <div>
                        <input
                          {...register(`educations.${i}.degreeName`)}
                          className={errInput(
                            Boolean(errors.educations?.[i]?.degreeName)
                          )}
                          placeholder="Indícanos el título obtenido"
                        />
                      </div>
                      <div>
                        <input
                          {...register(`educations.${i}.fieldOfStudy`)}
                          className={errInput(false)}
                          placeholder="¿A qué disciplina pertenece? (opcional)"
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          {...register(`educations.${i}.startYear`, {
                            valueAsNumber: true,
                          })}
                          className={errInput(
                            Boolean(errors.educations?.[i]?.startYear)
                          )}
                          placeholder="¿En qué año iniciaste?"
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          {...register(`educations.${i}.endYear`, {
                            valueAsNumber: true,
                          })}
                          className={errInput(
                            Boolean(errors.educations?.[i]?.endYear)
                          )}
                          placeholder="¿En qué año finalizaste?"
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => appendEducation({})}
                className="btn-secondary flex items-center gap-2"
              >
                <PlusCircle size={18} /> Agregar otra formación
              </button>
            </section>
          </>
        }
      />

      <AccordionSelector
        productName={"Certificaciones"}
        activeDropDown={activeDropDown}
        setActiveDropDown={setActiveDropDown}
        ComponentRender={
          <>
            <section className="space-y-6">
              <AnimatePresence mode="wait">
                {certificationFields.map((field, i) => (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    key={field.id}
                    className={errBox(hasCertErr(i))}
                  >
                    {certificationFields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCert(i)}
                        className="absolute top-2 right-2 text-cancelado hover:text-cancelado/80 cursor-pointer"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <input
                          {...register(`certifications.${i}.name`)}
                          className={errInput(
                            Boolean(errors.certifications?.[i]?.name)
                          )}
                          placeholder="Nombre de la certificación (opcional)"
                        />
                      </div>
                      <div>
                        <input
                          {...register(`certifications.${i}.authority`)}
                          className={errInput(false)}
                          placeholder="Institución o plataforma (opcional)"
                        />
                      </div>
                      <div>
                        <input
                          {...register(`certifications.${i}.url`)}
                          className={errInput(
                            Boolean(errors.certifications?.[i]?.url)
                          )}
                          placeholder="URL de verificación (opcional)"
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => appendCert({})}
                className="btn-secondary flex items-center gap-2"
              >
                <PlusCircle size={18} /> Agregar certificación
              </button>
              {typeof errors.certifications?.message === "string" && (
                <p className="error-form">{errors.certifications.message}</p>
              )}
            </section>
          </>
        }
      />
    </div>
  );
};
