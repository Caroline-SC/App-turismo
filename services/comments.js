export function combinarComentarios(atuais, recebidos) {
  const porId = new Map(atuais.map(comentario => [comentario.id, comentario]));
  for (const comentario of recebidos) porId.set(comentario.id, { ...porId.get(comentario.id), ...comentario });
  return [...porId.values()].sort((a, b) => (b.totalCurtidas - a.totalCurtidas)
    || (Date.parse(b.criadoEm) - Date.parse(a.criadoEm)) || b.id.localeCompare(a.id));
}
