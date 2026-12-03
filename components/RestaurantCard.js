import { Image, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Text from './AppText';
import { usePointPhoto } from '../hooks/usePointPhoto';
import { formatarDistancia } from '../services/nearby';

export default function RestaurantCard({ restaurante: r }) {
  const foto = usePointPhoto(r.imagemUrl, 500);
  return <View style={s.card}>
    <View style={s.info}><Text style={s.tag}>GASTRONOMIA · {r.culinaria || 'Restaurante'}</Text><Text style={s.nome}>{r.nome}</Text><Text style={s.detalhe}>{r.bairro}</Text><Text style={s.preco}>Estimativa: R$ {Number(r.precoPorPessoa).toFixed(2).replace('.', ',')} / pessoa</Text>{Number.isFinite(r.distanciaKm) && <Text style={s.detalhe}>{formatarDistancia(r.distanciaKm)} de distância</Text>}{Boolean(r.endereco) && <Text style={s.detalhe}>{r.endereco}</Text>}</View>
    <View style={s.foto}>{foto.uri ? <Image source={foto.source} onError={foto.aoErro} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Ionicons name="restaurant-outline" size={32} color="#c76a24" />}</View>
  </View>;
}
const s = StyleSheet.create({ card: { flexDirection:'row', backgroundColor:'#fff', borderRadius:15, overflow:'hidden', borderWidth:1, borderColor:'#f3c69e', borderLeftWidth:5, borderLeftColor:'#ed842e', marginBottom:10 }, info:{flex:1,padding:12,gap:4,minWidth:0}, tag:{color:'#ad5116',fontSize:10,fontWeight:'800'}, nome:{color:'#233943',fontSize:17,fontWeight:'800'}, detalhe:{color:'#63747b',fontSize:12}, preco:{color:'#a94b11',fontWeight:'700',fontSize:13}, foto:{width:'31%',minHeight:110,backgroundColor:'#fff0df',alignItems:'center',justifyContent:'center'} });
