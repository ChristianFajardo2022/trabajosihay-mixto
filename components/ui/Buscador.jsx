export const Buscador = ({ handleSearch, searchTerm }) => {
  return (
    <>
      <input
        type="text"
        placeholder="Buscar..."
        value={searchTerm}
        onChange={(e) => handleSearch(e.target.value)}
        className="input-search text-xs"
      />
    </>
  );
};
