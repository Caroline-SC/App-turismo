import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assinaturaDaNarracao, vincularNarracoes } from '../services/history.js';

test('a assinatura ignora diferenças de espaço e usa a mesma codificação da geração', () => {
  assert.equal(assinaturaDaNarracao('hello'), '4f9f2cab');
  assert.equal(assinaturaDaNarracao('  No período\n colonial. '), assinaturaDaNarracao('No período colonial.'));
});

test('usa a faixa correspondente sem repetir o cabeçalho e rejeita um texto alterado posteriormente', () => {
  const anterior = 'Parte da riqueza sustentou os casarões.';
  const texto = 'No período colonial, parte da riqueza sustentou os casarões.';
  const faixa = { anterior: assinaturaDaNarracao(anterior), assinatura: assinaturaDaNarracao(texto), texto, audio: 123 };
  for (const entrada of [anterior, texto]) {
    assert.deepEqual(vincularNarracoes([{ ano: 'Período colonial', texto: entrada }], [faixa]), [
      { ano: 'Período colonial', texto, audio: 123 },
    ]);
  }
  const novo = { ano: 'Período colonial', texto: 'Um capítulo novo.' };
  assert.deepEqual(vincularNarracoes([novo], [faixa]), [novo]);
});
