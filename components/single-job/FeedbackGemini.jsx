import { motion } from "framer-motion";

export const FeedbackGemini = ( { conversation } ) => {
  return (
    <div className="space-y-6 mb-6">
      { conversation.map( ( turn, index ) => (
        <div key={ index } className="opacity-80">
          <p className="font-semibold text-foregroundLigth/40">
            { turn.question }
          </p>
          <div className="pl-4 border-l-2 border-foregroundLigth/20 mt-2">
            <p className="italic text-foregroundLigth/40 ">
              { Array.isArray( turn.answer )
                ? turn.answer.join( ", " )
                : turn.answer }
            </p>
            { turn.score !== null && (
              <motion.div
                initial={ { opacity: 0 } }
                animate={ { opacity: 1 } }
                className="mt-2 flex items-center gap-3 bg-foregroundLigth/5 p-2 rounded-md"
              >
                <span className="font-bold text-sm text-yellowTH bg-yellowTH/20 px-2 py-1 rounded-full">
                  { turn.score }
                </span>
                <p className="text-xs text-foregroundLigth/60 ">
                  { turn.feedback }
                </p>
              </motion.div>
            ) }
          </div>
        </div>
      ) ) }
    </div>
  );
};