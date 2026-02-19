import RegistroWithPasswordReset from "@/components/auth/Registro";
import { CardComun } from "@/components/ui/CardComun";

function SignIn() {
  return (
    <CardComun>
      <RegistroWithPasswordReset />
    </CardComun>
  );
}

export default SignIn;
