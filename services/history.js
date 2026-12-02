export function assinaturaDaNarracao(texto) {
  let hash = 2166136261;
  const normalizado = String(texto ?? '').trim().replace(/\s+/g, ' ').normalize('NFC');
  for (const caractere of normalizado) hash = Math.imul(hash ^ caractere.codePointAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function vincularNarracoes(capitulos, faixas = []) {
  return capitulos.map((capitulo, indice) => {
    const faixa = faixas[indice];
    if (!faixa) return capitulo;
    const assinatura = assinaturaDaNarracao(capitulo.texto);
    if (assinatura !== faixa.assinatura && assinatura !== faixa.anterior) return capitulo;
    return { ...capitulo, texto: faixa.texto, audio: faixa.audio };
  });
}
