export const LoadingIndicator = ( { black } ) => {
  return (
    <div className={ `animate-spin rounded-full h-6 w-6 border-b-2 ${ black ? "border-black" : "border-yellowTH" } ` }></div>
  );
};