import { MessagesSquare } from "lucide-react";

export const InterviewButton = ({ handleClick }) => {
  return (
    <button
      className="btn-thirdary text-xs group/interview hvTr"
      onClick={handleClick}
    >
      <MessagesSquare
        size={14}
        className="text-foregroundLigth/70 mr-1 group-hover/interview:text-foregroundLigth transition-all duration-200"
      />
      Entrevista
    </button>
  );
};
