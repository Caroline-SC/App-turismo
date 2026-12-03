import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const native = require('react-native-web');
const { transformSync } = require('@babel/core');

test('Restaurantes abre com busca vazia sem texto solto dentro de View', () => {
  const source = readFileSync(new URL('../components/Restaurants.js', import.meta.url), 'utf8');
  const stub = {
    react: React,
    'react-native': native,
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0 }) },
    './AppText': native.Text,
    './Navbar': () => null,
    './RestaurantCard': () => null,
    '../context/AppContext': { useApp: () => ({ pontos: [] }) },
    '../services/api': { api: {} },
    '../services/adapters': { normalizar: s => s.toLowerCase() },
    '../services/nearby': { ordenarPorProximidade: lista => lista, coordenadaValida: () => true },
    '../hooks/useNavbarHeight': { useNavbarHeight: () => 70 },
  };
  const errors = [];
  const original = console.error;
  const render = input => {
    const { code } = transformSync(input, {
      babelrc: false, configFile: false,
      plugins: [require('@babel/plugin-transform-react-jsx'), require('@babel/plugin-transform-modules-commonjs')],
    });
    const mod = { exports: {} };
    new Function('require', 'module', 'exports', 'React', code)(id => stub[id], mod, mod.exports, React);
    return renderToStaticMarkup(React.createElement(mod.exports.default, { aoMudarAba() {} }));
  };
  console.error = (...args) => errors.push(args.join(' '));
  try {
    // Negative control: the original condition really triggers the web error.
    render(source.replace('Boolean(buscaPonto.trim()) &&', 'buscaPonto.trim() &&'));
    assert.ok(errors.some(e => e.includes('Unexpected text node')));
    errors.length = 0;
    const html = render(source);
    assert.match(html, /Restaurantes/);
    assert.ok(!errors.some(e => e.includes('Unexpected text node')), errors.join('\n'));
  } finally { console.error = original; }
});
