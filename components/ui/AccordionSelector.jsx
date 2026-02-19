import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

export const AccordionSelector = ( { productName, setActiveDropDown, activeDropDown, ComponentRender } ) => {


  return ( <div className="w-full">
    <button
      type="button"
      onClick={ () => setActiveDropDown( activeDropDown === productName ? null : productName ) }
      className="flex w-full cursor-pointer items-center justify-between rounded-md py-3 text-left"
    >
      <h3 className="text-lg ">{ productName }</h3>

      <motion.div animate={ { rotate: activeDropDown === productName ? 180 : 0 } }>
        <ChevronDown />
      </motion.div>
    </button>

    {/* Caja de botones Dinamicos */ }
    <ButtonsBox
      ComponentRender={ ComponentRender }
      activeDropDown={ activeDropDown }
      productName={ productName }
    />
  </div>
  );

};


const ButtonsBox = ( { ComponentRender, activeDropDown, productName } ) => {

  return (
    <AnimatePresence>
      { activeDropDown === productName && (
        <motion.div
          className="w-full overflow-hidden"
          initial={ { height: 0, opacity: 0 } }
          animate={ {
            height: "auto",
            opacity: 1,
            transition: {
              height: { duration: 0.4, ease: "easeInOut" },
              opacity: { duration: 0.25, delay: 0.15 },
            },
          } }
          // 4. Animación de salida
          exit={ {
            height: 0,
            opacity: 0,
            transition: {
              height: { duration: 0.4, ease: "easeInOut" },
              opacity: { duration: 0.25 },
            },
          } }
        >


          { ComponentRender }


        </motion.div>
      ) }
    </AnimatePresence>
  );
};



