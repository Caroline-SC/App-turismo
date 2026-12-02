import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combinarComentarios } from '../services/comments.js';
import { createApiClient } from '../services/api.js';

test('combina páginas sem duplicar e reordena ao curtir ou descurtir', () => {
  const antigo = { id: 'a', texto: 'Primeiro', totalCurtidas: 0, criadoEm: '2026-05-01' };
  const recente = { id: 'b', texto: 'Segundo', totalCurtidas: 0, criadoEm: '2026-05-02' };
  const curtido = combinarComentarios([antigo, recente], [{ id: 'a', curtido: true, totalCurtidas: 1 }, recente]);
  assert.deepEqual(curtido.map(c => c.id), ['a', 'b']);
  assert.equal(curtido[0].texto, 'Primeiro');
  assert.deepEqual(combinarComentarios(curtido, [{ id: 'a', totalCurtidas: 0 }]).map(c => c.id), ['b', 'a']);
});

test('a leitura de comentários é uma chamada independente da publicação', async () => {
  const chamadas = [];
  const api = createApiClient({ baseUrl: 'https://exemplo.test', fetchImpl: async (url, opcoes) => {
    chamadas.push({ url, ...opcoes });
    return { ok: true, json: async () => ({ success: true, comentarios: [] }) };
  } });
  await api.comentarios('dique-do-tororo');
  assert.equal(chamadas[0].method, 'GET');
  assert.equal(chamadas[0].body, undefined);
  assert.equal(new URL(chamadas[0].url).pathname, '/api/pontos/dique-do-tororo/comentarios');
  await api.curtirComentario('dique-do-tororo', 'abc', true);
  assert.equal(chamadas[1].method, 'PUT');
  assert.deepEqual(JSON.parse(chamadas[1].body), { curtido: true });
});
