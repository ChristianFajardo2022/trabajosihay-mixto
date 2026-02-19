import "./ToogleTheme.css";
export const ToogleTheme = ({ handleToggleTheme, theme }) => {
  return (
    <>
      <input
        type="checkbox"
        className="checkbox"
        id="checkbox"
        checked={theme === "dark"}
        onChange={() => handleToggleTheme()}
      />
      <label htmlFor="checkbox" className="checkbox-label bg-backgroundLigth">
        <i className="w-4 h-4">
          <img className="invert" src="/iconos/moon.svg" alt="" />
        </i>
        <i className="w-4 h-4">
          <img className="" src="/iconos/sun.svg" alt="" />
        </i>

        <span className="ball bg-foreground"></span>
      </label>
    </>
  );
};
