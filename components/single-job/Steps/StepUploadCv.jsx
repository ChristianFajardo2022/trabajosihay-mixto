import { errInput } from "@/lib/utils/helpers/helpers";
import { UploadCloud, XCircle } from "lucide-react";

export const StepUploadCv = ({
  register,
  setValue,
  setError,
  errors,
  setServerError,
  setCvStatusMsg,
  cvStatusMsg,
  setCvFile,
  cvFile,
  clearErrors,
}) => {
  const onPickCv = (e) => {
    const f = e.target.files?.[0] || null;
    setServerError(null);
    setCvStatusMsg("");

    if (!f) {
      setCvFile(null);
      setValue("cvFile", "", { shouldValidate: true });
      setError("cvFile", { type: "manual", message: "Debes subir tu PDF." });
      return;
    }
    if (f.type !== "application/pdf") {
      setCvStatusMsg("Error: solo PDF.");
      setCvFile(null);
      setValue("cvFile", "", { shouldValidate: true });
      setError("cvFile", {
        type: "manual",
        message: "Debes subir un PDF válido.",
      });
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setCvStatusMsg("Error: máx. 5MB.");
      setCvFile(null);
      setValue("cvFile", "", { shouldValidate: true });
      setError("cvFile", {
        type: "manual",
        message: "El PDF no debe superar 5MB.",
      });
      return;
    }

    setCvFile(f);
    setCvStatusMsg(`Archivo cargado`);
    clearErrors("cvFile");
    setValue("cvFile", "ok", { shouldValidate: true });
  };

  return (
    <section className="w-full space-y-4 text-center max-w-md mx-auto">
       

      <div className="flex flex-col items-center justify-center w-full">
        <label
          htmlFor="cv-upload"
          className="flex flex-col items-center justify-center w-full h-48 border-2 border-foregroundLigth/20 border-dashed rounded-lg cursor-pointer bg-backgroundLigth/80 hover:bg-backgroundLigth"
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <UploadCloud className="w-8 h-8 mb-4 text-foregroundLigth/50" />
            <p className="mb-2 text-sm text-foregroundLigth/80">
              <span className="font-semibold">Haz clic para subir tu CV</span>
            </p>
            <p className="text-xs text-foregroundLigth/50">PDF (MÁX. 5MB)</p>
          </div>
          <input
            id="cv-upload"
            type="file"
            className="hidden"
            accept=".pdf"
            onChange={onPickCv}
          />
        </label>

        {/* Campo virtual que enlaza el estado del PDF con RHF */}
        <input
          type="hidden"
          {...register("cvFile")}
          value={cvFile ? "ok" : ""}
        />
      </div>

      {cvFile && (
        <div className="mt-4 text-left p-3 bg-backgroundLigth/90 rounded-md flex items-center justify-between">
          <span className="text-sm text-confirm">{cvFile.name}</span>
          <button
            type="button"
            onClick={() => {
              setCvFile(null);
              setCvStatusMsg("");
              setValue("cvFile", "", { shouldValidate: true });
              setError("cvFile", {
                type: "manual",
                message: "Debes subir tu PDF.",
              });
            }}
            className="cursor-pointer text-cancelado/80 hover:text-cancelado"
          >
            <XCircle size={20} />
          </button>
        </div>
      )}
      {cvStatusMsg && (
        <p
          className={`text-sm mt-2 ${
            cvStatusMsg.startsWith("Error:")
              ? "text-red-400"
              : "text-foregroundLigth/40"
          }`}
        >
          {" "}
          {cvStatusMsg.startsWith("Error:") && cvStatusMsg}{" "}
        </p>
      )}
    </section>
  );
};
