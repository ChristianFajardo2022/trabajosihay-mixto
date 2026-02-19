export const toPlain = ( value, seen = new WeakSet() ) => {
  // primitivos y null
  if ( value === null || typeof value !== "object" ) return value;

  // evita ciclos
  if ( seen.has( value ) ) return null;
  seen.add( value );

  // Firestore Timestamp o similares (tienen toDate)
  if ( typeof value.toDate === "function" ) {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }

  // Date nativa
  if ( value instanceof Date ) {
    try {
      return value.toISOString();
    } catch {
      return null;
    }
  }

  // Evita objetos con métodos prohibidos (toJSON, etc.)
  if ( typeof value.toJSON === "function" ) {
    try {
      const v = value.toJSON(); // lo vuelvo “plain”
      return toPlain( v, seen );
    } catch {
      // si falla, intenta toString como último recurso
      return String( value );
    }
  }

  // Arrays
  if ( Array.isArray( value ) ) {
    return value.map( ( el ) => toPlain( el, seen ) );
  }

  // Objetos “normales”
  const out = {};
  for ( const [ k, v ] of Object.entries( value ) ) {
    // omite funciones / símbolos / undefined
    if (
      typeof v === "function" ||
      typeof v === "symbol" ||
      typeof v === "undefined"
    )
      continue;
    out[ k ] = toPlain( v, seen );
  }
  return out;
};