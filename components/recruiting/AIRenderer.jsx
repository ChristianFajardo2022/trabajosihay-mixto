/* Reemplaza tu AIRenderer por este (drop-in) */
function AIRenderer({ content }) {
  if (!content) return null;

  // 1) Parseo seguro
  let data = null;
  if (typeof content === "string") {
    try {
      data = JSON.parse(content);
    } catch {
      // Si es texto normal, muéstralo tal cual.
      return <pre className="whitespace-pre-wrap font-sans">{content}</pre>;
    }
  } else if (typeof content === "object") {
    data = content;
  }

  // 2) Normalización -> siempre { blocks: [...] }
  //   - Si ya viene con blocks, lo usamos.
  //   - Si viene como un único bloque (tiene "type"), lo envolvemos.
  //   - Si viene como "tabla suelta" (columns/rows), lo tratamos como table block.
  if (!data) return null;

  if (!Array.isArray(data.blocks)) {
    if (data.type) {
      data = { blocks: [data] };
    } else if (
      (Array.isArray(data.columns) || Array.isArray(data.rows)) &&
      !data.blocks
    ) {
      data = { blocks: [{ type: "table", ...data }] };
    } else if (Array.isArray(data)) {
      // Si viene un array de bloques
      data = { blocks: data };
    } else {
      // No reconocible -> muestro JSON formateado
      return (
        <pre className="whitespace-pre-wrap font-sans">
          {typeof content === "string" ? content : JSON.stringify(content, null, 2)}
        </pre>
      );
    }
  }

  // 3) Render de bloques
  return (
    <div className="space-y-3">
      {data.blocks.map((b, idx) => {
        if (!b || !b.type) return null;

        if (b.type === "heading") {
          const level = Number(b.level) || 2;
          const text = b.text ?? "";
          const common = "font-semibold leading-tight";
          if (level === 1) return <h1 key={idx} className={`text-2xl ${common}`}>{text}</h1>;
          if (level === 2) return <h2 key={idx} className={`text-xl ${common}`}>{text}</h2>;
          return <h3 key={idx} className={`text-lg ${common}`}>{text}</h3>;
        }

        if (b.type === "paragraph") {
          return (
            <p key={idx} className="text-sm opacity-95 whitespace-pre-wrap">
              {b.text ?? ""}
            </p>
          );
        }

        if (b.type === "bulleted_list") {
          const items = Array.isArray(b.items) ? b.items : [];
          return (
            <ul key={idx} className="list-disc pl-5 text-sm space-y-1">
              {items.map((it, i) => <li key={i}>{String(it)}</li>)}
            </ul>
          );
        }

        if (b.type === "table") {
          const title = b.title ?? null;
          const columns = Array.isArray(b.columns) ? b.columns : [];
          const rows = Array.isArray(b.rows) ? b.rows : [];
          return (
            <div key={idx} className="space-y-2">
              {title ? <div className="text-sm font-semibold">{title}</div> : null}
              <div className="overflow-x-auto">
                <table className="w-full text-xs border border-white/15 rounded">
                  {columns.length > 0 && (
                    <thead>
                      <tr>
                        {columns.map((c, i) => (
                          <th key={i} className="border-b px-2 py-1 text-left font-semibold opacity-80">
                            {String(c)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {rows.map((r, ri) => (
                      <tr key={ri} className="border-b border-white/10">
                        {(Array.isArray(r) ? r : [r]).map((cell, ci) => (
                          <td key={ci} className="px-2 py-1 align-top whitespace-pre-wrap">
                            {String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        // Fallback: dump
        return (
          <pre key={idx} className="whitespace-pre-wrap text-xs opacity-80">
            {JSON.stringify(b, null, 2)}
          </pre>
        );
      })}
    </div>
  );
}
