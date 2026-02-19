"use client";

import { AnimatePresence, motion } from "framer-motion";
import { PlusCircle, Trash2 } from "lucide-react";
import { AccordionSelector } from "@/components/ui/AccordionSelector";
import { errBox, errInput } from "@/lib/utils/helpers/helpers";
import LanguagesSelector from "@/components/LanguageSelector";

export const StepExperience = ({
  register,
  positionFields,
  removePosition,
  errors,
  control,
  appendPosition,
  setActiveDropDown,
  activeDropDown,
}) => {
  const hasPosErr = (i) => Boolean(errors?.positions?.[i]);
  const items = [
    {
      title: "Experiencia",
      component: (
        <>
          <section className="space-y-6 w-full">
            <AnimatePresence mode="wait">
              {positionFields.map((field, i) => (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  key={field.id}
                  className={errBox(hasPosErr(i))}
                >
                  {positionFields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePosition(i)}
                      className="absolute cursor-pointer top-2 right-2 text-cancelado hover:text-cancelado/80"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <input
                        {...register(`positions.${i}.title`)}
                        className={errInput(
                          Boolean(errors.positions?.[i]?.title)
                        )}
                        placeholder="¿Qué cargo ocupabas? Ej: Analista de datos"
                      />
                    </div>
                    <div>
                      <input
                        {...register(`positions.${i}.companyName`)}
                        className={errInput(
                          Boolean(errors.positions?.[i]?.companyName)
                        )}
                        placeholder="Nombre de la empresa"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <textarea
                        {...register(`positions.${i}.description`)}
                        className={errInput(false)}
                        rows={3}
                        placeholder="¿Cuáles eran tus funciones?"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        {...register(`positions.${i}.startYear`, {
                          valueAsNumber: true,
                        })}
                        className={errInput(
                          Boolean(errors.positions?.[i]?.startYear)
                        )}
                        placeholder="¿En qué año iniciaste?"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        {...register(`positions.${i}.endYear`, {
                          valueAsNumber: true,
                        })}
                        className={errInput(
                          Boolean(errors.positions?.[i]?.endYear)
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
              onClick={() => appendPosition({})}
              className="btn-secondary flex items-center gap-2"
            >
              <PlusCircle size={18} /> Agregar otra experiencia
            </button>
          </section>
        </>
      ),
    },
    {
      title: "Habilidades",
      component: (
        <>
          <section className="space-y-4">
            <div className="py-4 px-2">
              <textarea
                {...register("skills")}
                className={errInput(Boolean(errors.skills))}
                rows={4}
                placeholder="React, Next.js, Node.js, TypeScript, SQL..."
              />
              <p className="text-xs text-gray-400 mt-1">
                Escribe tus habilidades separadas por comas.
              </p>
            </div>
          </section>
        </>
      ),
    },
    {
      title: "Idiomas",
      component: (
        <>
          <section className="space-y-4">
            <LanguagesSelector
              control={control}
              register={register}
              errors={errors}
              name="languages"
              title="Idiomas"
            />
          </section>
        </>
      ),
    },
  ];
  return (
    <div className="w-full overflow-hidden">
      {items.map((item, inx) => (
        <AccordionSelector
          key={inx}
          productName={item.title}
          activeDropDown={activeDropDown}
          setActiveDropDown={setActiveDropDown}
          ComponentRender={item.component}
        />
      ))}
    </div>
  );
};
