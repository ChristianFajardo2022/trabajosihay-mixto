import { errInput } from "@/lib/utils/helpers/helpers";

export const StepProfile = ({ register, errors }) => {
  return (
    <section className="space-y-4 w-full">
      <h3>Empecemos con algunos datos:</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <input
            {...register("firstName")}
            className={errInput(Boolean(errors.firstName))}
            placeholder="Tus nombres"
          />
        </div>
        <div>
          <input
            {...register("lastName")}
            className={errInput(Boolean(errors.lastName))}
            placeholder="Tus apellidos"
          />
        </div>
      </div>
      <div>
        <input
          {...register("headline")}
          className={errInput(Boolean(errors.headline))}
          placeholder="Titular profesional Ej: Desarrollador Full-Stack"
        />
      </div>
      <div>
        <label className="label-form">Resumen (acerca de ti)</label>
        <textarea
          {...register("summary")}
          className={errInput(Boolean(errors.summary))}
          rows={4}
          placeholder="Describe brevemente tu experiencia..."
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <input
            {...register("city")}
            className={errInput(Boolean(errors.city))}
            placeholder="Ciudad"
          />
        </div>
        <div>
          <input
            {...register("country")}
            className={errInput(Boolean(errors.country))}
            placeholder="País"
          />
        </div>
      </div>
    </section>
  );
};
