import { getDisplayName, getInitial } from "@/lib/utils/helpers/helpers";
import { useEffect, useState } from "react";

export const Avatar = ({ profile, user }) => {
  const displayName = getDisplayName(profile, user);
  const initial = getInitial(profile, user);

  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgBroken(false);
  }, [profile, user?.uid]);

  const showImage = !!profile && !imgBroken;

  return (
    <>
      {showImage ? (
        <img
          src={profile}
          alt="Avatar de usuario"
          className="w-full h-full object-cover"
          onError={() => setImgBroken(true)}
        />
      ) : (
        <div
          className="w-full h-full bg-yellowTH/20 text-yellowTH flex items-center justify-center font-semibold uppercase select-none"
          title={displayName}
        >
          {initial}
        </div>
      )}
    </>
  );
};
