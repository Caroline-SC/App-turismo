import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Linking, Modal, Platform, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import { useAnimationValue } from '../hooks/useAnimationValue';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNearbyLocation } from '../hooks/useNearbyLocation';
import { usePointPhoto } from '../hooks/usePointPhoto';
import { coordenadaValida, creditoFoto } from '../services/nearby';
import { avisar } from '../services/notify';
import Navbar from './Navbar';
import HistoryReader from './HistoryReader';
import PlaceComments from './PlaceComments';
import { RestaurantList } from './Restaurants';
import { useNavbarHeight } from '../hooks/useNavbarHeight';

const TourMap = lazy(() => import('./TourMap'));
const AZUL = '#0097b2';
const NATIVO = Platform.OS !== 'web';

export default function PlaceMore({ local, foto, reduzido, carregando, erro, aoTentar, aoVoltar, aoMudarAba, favoritado, aoFavoritar, salvando, paginaInicial = 'menu' }) {
  const insets = useSafeAreaInsets();
  const alturaNav = useNavbarHeight();
  const [pagina, setPagina] = useState(paginaInicial);
  const imagem = usePointPhoto(foto, 960);
  const credito = creditoFoto(foto);
  const entrada = useAnimationValue(0);
  useEffect(() => {
    entrada.setValue(reduzido ? 1 : 0);
    if (reduzido) return;
    const animacao = Animated.timing(entrada, { toValue: 1, duration: 350, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO });
    animacao.start(); return () => animacao.stop();
  }, [pagina, reduzido, entrada]);
  const navegar = aba => { aoVoltar(); aoMudarAba(aba); };
  return <Modal visible animationType={reduzido ? 'none' : 'fade'} onRequestClose={aoVoltar} statusBarTranslucent>
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.corpo, { bottom: alturaNav }]}>
        {pagina !== 'mapa' && pagina !== 'comentarios' && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Boolean(imagem.uri) && <Image key={imagem.key} source={imagem.source} resizeMode="cover" blurRadius={pagina === 'historia' ? 18 : 4} style={styles.foto} onError={imagem.aoErro} />}
          <View style={styles.escurecer} /><View style={styles.gradiente} />
        </View>}
        <View style={[styles.cabecalho, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity style={styles.voltar} onPress={aoVoltar} accessibilityRole="button" accessibilityLabel="Voltar para Explorar">
            <Ionicons name="arrow-back" size={22} color="#ffffff" /><Text style={styles.voltarTexto}>Explorar</Text>
          </TouchableOpacity>
          <Text style={styles.paginaLegenda}>{pagina === 'historia' ? 'HISTÓRIA' : pagina === 'mapa' ? 'COMO CHEGAR' : pagina === 'comentarios' ? 'COMENTÁRIOS' : 'SAIBA MAIS'}</Text>
          {pagina === 'menu' ? <TouchableOpacity style={styles.iconeBotao} onPress={aoFavoritar} disabled={salvando} accessibilityRole="button" accessibilityLabel={favoritado ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}><Ionicons name={favoritado ? 'heart' : 'heart-outline'} size={23} color="#74dbe9" /></TouchableOpacity> : <TouchableOpacity style={styles.iconeBotao} onPress={() => setPagina('menu')} accessibilityRole="button" accessibilityLabel="Ver opções do lugar"><Ionicons name="grid-outline" size={21} color="#74dbe9" /></TouchableOpacity>}
        </View>
        <Animated.View style={[styles.conteudo, { opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
          {pagina === 'menu' ? <ScrollView contentContainerStyle={styles.menu} showsVerticalScrollIndicator={false}>
            <Text style={styles.sobretitulo}>CADA LUGAR, UMA DESCOBERTA</Text>
            <Text accessibilityRole="header" style={styles.nome}>{local.nome}</Text>
            <Text style={styles.bairro}>{local.bairro} · Salvador</Text>
            {credito && <TouchableOpacity onPress={() => Linking.openURL(credito.pagina).catch(erro => avisar('Créditos da foto', erro.message))} accessibilityRole="link"><Text style={styles.creditoFoto}>Foto: {credito.autor} · {credito.licenca}</Text></TouchableOpacity>}
            <Text style={styles.menuResumo}>Escolha como quer conhecer este lugar.</Text>
            <TouchableOpacity style={styles.opcao} onPress={() => setPagina('historia')} accessibilityRole="button">
              <View style={styles.opcaoIcone}><Ionicons name="book-outline" size={27} color="#75dfed" /></View>
              <View style={styles.opcaoTextos}><Text style={styles.opcaoTitulo}>História</Text><Text style={styles.opcaoResumo}>Uma viagem pelas histórias deste lugar, capítulo por capítulo.</Text></View><Ionicons name="arrow-forward" size={22} color="#75dfed" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.opcao} onPress={() => setPagina('mapa')} accessibilityRole="button">
              <View style={styles.opcaoIcone}><Ionicons name="navigate-outline" size={27} color="#75dfed" /></View>
              <View style={styles.opcaoTextos}><Text style={styles.opcaoTitulo}>Como chegar</Text><Text style={styles.opcaoResumo}>Encontre o ponto no mapa e prepare sua visita.</Text></View><Ionicons name="arrow-forward" size={22} color="#75dfed" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.opcao} onPress={() => setPagina('comentarios')} accessibilityRole="button">
              <View style={styles.opcaoIcone}><Ionicons name="chatbubbles-outline" size={27} color="#75dfed" /></View>
              <View style={styles.opcaoTextos}><Text style={styles.opcaoTitulo}>Comentários</Text><Text style={styles.opcaoResumo}>Veja fotos, dicas e relatos de quem já visitou.</Text></View><Ionicons name="arrow-forward" size={22} color="#75dfed" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.opcao} onPress={() => setPagina('restaurantes')} accessibilityRole="button"><View style={styles.opcaoIcone}><Ionicons name="restaurant-outline" size={27} color="#ffae68" /></View><View style={styles.opcaoTextos}><Text style={styles.opcaoTitulo}>Restaurantes próximos</Text><Text style={styles.opcaoResumo}>Encontre onde comer perto deste ponto.</Text></View><Ionicons name="arrow-forward" size={22} color="#ffae68" /></TouchableOpacity>
          </ScrollView> : pagina === 'restaurantes' ? <RestaurantList pontoInicial={local} /> : pagina === 'historia' ? <HistoryReader key={local.id} local={local} carregando={carregando} erro={erro} aoTentar={aoTentar} />
            : pagina === 'comentarios' ? <PlaceComments key={local.id} local={local} /> : <ComoChegar local={local} />}
        </Animated.View>
      </View>
      <Navbar abaAtiva="explore" aoMudarAba={navegar} />
    </View>
  </Modal>;
}

function ComoChegar({ local }) {
  const gps = useNearbyLocation();
  const [centralizar, setCentralizar] = useState(0);
  const valido = coordenadaValida(local);
  const regiao = useMemo(() => ({ latitude: local.latitude, longitude: local.longitude, latitudeDelta: 0.012, longitudeDelta: 0.012 }), [local.latitude, local.longitude]);
  const abrirNavegacao = () => {
    if (!valido) return;
    const params = new URLSearchParams({ api: '1', destination: `${local.latitude},${local.longitude}` });
    if (coordenadaValida(gps.coords)) params.set('origin', `${gps.coords.latitude},${gps.coords.longitude}`);
    Linking.openURL('https://www.google.com/maps/dir/?' + params).catch(err => avisar('Como chegar', err.message));
  };
  return <View style={styles.mapaPagina}>
    <View style={styles.mapaTituloLinha}><View style={styles.mapaTituloTextos}><Text accessibilityRole="header" style={styles.mapaTitulo}>{local.nome}</Text><Text style={styles.mapaBairro}>{local.bairro} · Salvador</Text></View><Ionicons name="location" size={25} color={AZUL} /></View>
    <View style={styles.mapa}>
      {valido ? <Suspense fallback={<View style={styles.mapaEstado}><ActivityIndicator color={AZUL} /><Text style={styles.mapaAviso}>Abrindo o mapa…</Text></View>}><TourMap style={styles.mapaPreenchido} regiao={regiao} pontos={[local]} aoAbrirLocal={() => {}} localizacaoPermitida={gps.status === 'concedida'} centralizar={centralizar} paddingMapa={{ top: 15, left: 15, bottom: 15, right: 15 }} /></Suspense> : <View style={styles.mapaEstado}><Ionicons name="map-outline" size={40} color={AZUL} /><Text style={styles.mapaAviso}>A localização deste ponto ainda não foi cadastrada.</Text></View>}
      {valido && <TouchableOpacity onPress={() => setCentralizar(n => n + 1)} style={styles.centralizar} accessibilityRole="button" accessibilityLabel="Centralizar no ponto turístico"><Ionicons name="locate-outline" size={25} color={AZUL} /></TouchableOpacity>}
    </View>
    <ScrollView style={styles.visitaScroll} contentContainerStyle={styles.visita}>
      <Text style={styles.visitaTitulo}>Planeje sua visita</Text><Text style={styles.visitaTexto}>{local.precoInfo}</Text>
      {gps.status !== 'concedida' && <TouchableOpacity onPress={gps.atualizar} disabled={gps.status === 'obtendo'}><Text style={styles.localizacaoTexto}>{gps.status === 'obtendo' ? 'Buscando sua localização…' : 'Ativar minha localização'}</Text></TouchableOpacity>}
      {valido && <TouchableOpacity style={styles.botao} onPress={abrirNavegacao} accessibilityRole="button"><Ionicons name="navigate-outline" size={20} color="#ffffff" /><Text style={styles.botaoTexto}>Abrir navegação</Text><Ionicons name="open-outline" size={17} color="#ffffff" /></TouchableOpacity>}
      {valido && <Text style={styles.rotaLegenda}>Veja o trajeto e siga as orientações no Google Maps.</Text>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#081e29' }, corpo: { position: 'absolute', top: 0, left: 0, right: 0 }, conteudo: { flex: 1 },
  foto: { position: 'absolute', top: -20, left: -20, width: '112%', height: '112%' }, escurecer: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(3, 17, 27, 0.62)' }, gradiente: { ...StyleSheet.absoluteFill, backgroundImage: 'linear-gradient(180deg, rgba(3,17,27,0.35) 0%, rgba(3,17,27,0.1) 45%, rgba(3,17,27,0.65) 100%)' },
  cabecalho: { paddingHorizontal: 18, paddingBottom: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(4, 23, 33, 0.35)', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }, voltar: { flexDirection: 'row', gap: 7, alignItems: 'center', minHeight: 44, flexWrap: 'wrap', minWidth: 0, maxWidth: '100%', width: '34%' }, voltarTexto: { color: '#ffffff', fontSize: 14, fontWeight: '600', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 20 }, paginaLegenda: { flex: 1, textAlign: 'center', color: '#93c6d0', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 13 }, iconeBotao: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  menu: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 30 }, sobretitulo: { color: '#75dfed', fontSize: 9, fontWeight: '800', letterSpacing: 1.7, marginBottom: 12, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 13 }, nome: { color: '#ffffff', fontSize: 33, lineHeight: 47, fontWeight: '800', letterSpacing: -0.7, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' }, bairro: { color: '#c7e1e6', fontSize: 14, marginTop: 10, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 20 }, menuResumo: { color: '#d9e9ec', fontSize: 15, lineHeight: 24, marginTop: 24, marginBottom: 20, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: 'rgba(255,255,255,0.11)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderRadius: 22, padding: 18, marginBottom: 14, flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }, opcaoIcone: { width: 45, height: 52, justifyContent: 'center', alignItems: 'center' }, opcaoTextos: { flex: 1, minWidth: 0 }, opcaoTitulo: { color: '#ffffff', fontSize: 20, fontWeight: '700', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 28 }, opcaoResumo: { color: '#d3e3e7', fontSize: 13, lineHeight: 20, marginTop: 5, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' },
  botao: { backgroundColor: AZUL, borderRadius: 26, paddingHorizontal: 20, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }, botaoTexto: { color: '#ffffff', fontSize: 15, fontWeight: '700', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 21, width: '80%' }, fimHistoria: { alignSelf: 'center', marginTop: 12 },
  creditoFoto: { color: '#b6dbe2', fontSize: 11, lineHeight: 18, marginTop: 10, textDecorationLine: 'underline', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' },
  mapaPagina: { flex: 1, backgroundColor: '#f4f9fa' }, mapaTituloLinha: { flexDirection: 'row', alignItems: 'center', padding: 21, gap: 12, flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }, mapaTituloTextos: { flex: 1 }, mapaTitulo: { color: '#143e49', fontSize: 23, fontWeight: '800', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 33 }, mapaBairro: { color: '#6a838a', fontSize: 13, marginTop: 6, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 19 }, mapa: { flex: 1, minHeight: 150, marginHorizontal: 18, borderRadius: 24, overflow: 'hidden', backgroundColor: '#e4eff2' }, mapaPreenchido: { width: '100%', height: '100%' }, mapaEstado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 15 }, mapaAviso: { color: '#526e77', textAlign: 'center', lineHeight: 22, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' }, centralizar: { position: 'absolute', bottom: 15, right: 15, backgroundColor: '#ffffff', width: 47, height: 47, borderRadius: 24, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  visitaScroll: { flexGrow: 0, maxHeight: '42%' }, visita: { padding: 21, gap: 10 }, visitaTitulo: { fontSize: 17, fontWeight: '700', color: '#143e49', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%', lineHeight: 24 }, visitaTexto: { fontSize: 14, lineHeight: 21, color: '#526e77', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' }, localizacaoTexto: { fontSize: 13, lineHeight: 20, color: AZUL, paddingVertical: 4, flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' }, rotaLegenda: { fontSize: 11, lineHeight: 17, textAlign: 'center', color: '#70868d', flexShrink: 1, flexWrap: 'wrap', minWidth: 0, includeFontPadding: true, maxWidth: '100%' },
});
