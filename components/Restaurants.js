import { useEffect, useState } from 'react';
import { ScrollView, TextInput, TouchableOpacity, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from './AppText';
import Navbar from './Navbar';
import RestaurantCard from './RestaurantCard';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { normalizar } from '../services/adapters';
import { ordenarPorProximidade, coordenadaValida } from '../services/nearby';
import { useNavbarHeight } from '../hooks/useNavbarHeight';

export function RestaurantList({ pontoInicial = null } = {}) {
  const { pontos } = useApp();
  const [lista,setLista] = useState([]), [estado,setEstado] = useState('Carregando restaurantes…');
  const [tentativa,setTentativa] = useState(0), [falhou,setFalhou] = useState(false);
  const [nome,setNome] = useState(''), [bairro,setBairro] = useState(''), [culinaria,setCulinaria] = useState(''), [faixa,setFaixa] = useState(''), [ponto,setPonto] = useState(pontoInicial), [buscaPonto,setBuscaPonto] = useState('');
  useEffect(() => {
    let ativo = true;
    api.restaurantes().then(r => {
      if (!Array.isArray(r.restaurantes)) throw new Error('O catálogo de restaurantes está indisponível.');
      if (ativo) { setLista(r.restaurantes); setEstado(''); setFalhou(false); }
    }).catch(e => { if (ativo) { setEstado(e.message); setFalhou(true); } });
    return () => { ativo = false; };
  }, [tentativa]);
  const inclui = (a,b) => normalizar(a || '').includes(normalizar(b));
  const resultados = ordenarPorProximidade(lista.filter(r => inclui(r.nome,nome) && inclui(r.bairro,bairro) && inclui(r.culinaria,culinaria) && (!faixa || r.faixaPreco === faixa)),ponto).filter(r => !ponto || (Number.isFinite(r.distanciaKm) && r.distanciaKm <= 3));
  return <ScrollView style={s.body} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
    <Text style={s.titulo}>Restaurantes</Text><Text style={s.sub}>Descubra onde comer em Salvador.</Text>
    {([{v:nome,set:setNome,label:'Nome do restaurante'},{v:bairro,set:setBairro,label:'Bairro'},{v:culinaria,set:setCulinaria,label:'Tipo de culinária'},{v:buscaPonto,set:setBuscaPonto,label:'Buscar ponto turístico próximo'}]).map(({v,set,label}) => <TextInput key={label} style={s.input} value={v} onChangeText={set} placeholder={label} accessibilityLabel={label} />)}
    {Boolean(buscaPonto.trim()) && pontos.filter(p => coordenadaValida(p) && inclui(p.nome,buscaPonto)).slice(0,6).map(p => <TouchableOpacity key={p.id} style={s.chip} onPress={() => {setPonto(p);setBuscaPonto('');}}><Text>{p.nome}</Text></TouchableOpacity>)}
    {ponto && <TouchableOpacity style={s.chip} onPress={() => setPonto(null)}><Text>Até 3 km de {ponto.nome} · Limpar ×</Text></TouchableOpacity>}
    <View style={s.linha}>{[['','Todos'],['economico','Até R$ 50'],['moderado','R$ 50–100'],['premium','Acima de R$ 100']].map(([id,label]) => <TouchableOpacity key={id} style={[s.chip,faixa === id && s.ativo]} onPress={() => setFaixa(id)}><Text style={faixa === id ? {color:'#fff'} : {color:'#a94b11'}}>{label}</Text></TouchableOpacity>)}</View>
    <Text style={s.sub}>{estado || `${resultados.length} restaurantes encontrados`}</Text>
    {falhou && <TouchableOpacity style={s.chip} onPress={() => { setFalhou(false); setEstado('Carregando restaurantes…'); setTentativa(n => n+1); }}><Text>Tentar novamente</Text></TouchableOpacity>}
    {resultados.map(r => <RestaurantCard key={r.id} restaurante={r} />)}
    {!estado && !resultados.length && <Text style={s.sub}>Nenhum restaurante encontrado. Altere os filtros ou aguarde novos cadastros.</Text>}
  </ScrollView>;
}
export default function Restaurants({ aoMudarAba }) {
  const insets = useSafeAreaInsets(), altura = useNavbarHeight();
  return <View style={{flex:1,paddingTop:insets.top,paddingBottom:altura,backgroundColor:'#fff8ef'}}><RestaurantList /><Navbar abaAtiva="restaurants" aoMudarAba={aoMudarAba} /></View>;
}
const s = StyleSheet.create({body:{flex:1,backgroundColor:'#fff8ef'},conteudo:{padding:18,gap:10},titulo:{fontSize:28,fontWeight:'800',color:'#243e48'},sub:{color:'#63747b',fontSize:14},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#ead8c6',borderRadius:12,padding:13,color:'#263943'},linha:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{borderRadius:20,padding:10,backgroundColor:'#ffeedc'},ativo:{backgroundColor:'#b85619'}});
