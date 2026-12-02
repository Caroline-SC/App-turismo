import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import Text from './AppText';
import { vincularNarracoes } from '../services/history';
import { narracoes } from '../services/narracoesGeradas';

export default function HistoryReader({ local, carregando, erro, aoTentar }) {
  const capitulos = useMemo(() => vincularNarracoes(local.historia || [], narracoes[local.id]), [local.historia, local.id]);
  const fontes = useMemo(() => capitulos.every(capitulo => capitulo.audio != null) ? capitulos.map(c => c.audio) : [], [capitulos]);
  const playlist = useAudioPlaylist({ sources: fontes, loop: 'none' });
  const status = useAudioPlaylistStatus(playlist);
  const temAudio = fontes.length > 0;
  const [indice, setIndice] = useState(0);
  const [erroAudio, setErroAudio] = useState(false);
  const atual = Math.min(temAudio ? status.currentIndex : indice, Math.max(0, capitulos.length - 1));
  const capitulo = capitulos[atual];

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  function selecionar(proximo) {
    setErroAudio(false);
    if (temAudio) playlist.skipTo(proximo);
    setIndice(proximo);
  }

  async function alternarNarracao() {
    setErroAudio(false);
    try {
      if (status.playing) playlist.pause();
      else {
        if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) await playlist.seekTo(0);
        playlist.play();
      }
    } catch {
      setErroAudio(true);
    }
  }

  return <View style={styles.container}>
    <View style={styles.cabecalho}>
      <Text style={styles.local}>{local.nome}</Text>
      {capitulo && <Text accessibilityLiveRegion="polite" style={styles.contagem}>Parte {atual + 1} de {capitulos.length}</Text>}
    </View>
    <ScrollView key={atual} style={styles.scroll} contentContainerStyle={styles.centro}>
      {capitulo ? <View style={styles.cartao}>
        {Boolean(capitulo.ano && capitulo.titulo) && <Text style={styles.periodo}>{capitulo.ano}</Text>}
        <Text accessibilityRole="header" style={styles.titulo}>{capitulo.titulo || capitulo.ano || `Parte ${atual + 1}`}</Text>
        <Text style={styles.texto}>{capitulo.texto}</Text>
        {Boolean(capitulo.curiosidade) && <Text style={styles.curiosidade}>{capitulo.curiosidade}</Text>}
      </View> : <View style={styles.cartao}>
        {carregando && <ActivityIndicator color="#75dfed" />}
        <Text style={styles.texto}>{carregando ? 'Carregando a história…' : erro || 'A história completa ainda não foi cadastrada.'}</Text>
        {!carregando && Boolean(erro) && <TouchableOpacity onPress={aoTentar} accessibilityRole="button"><Text style={styles.contagem}>Tentar novamente</Text></TouchableOpacity>}
      </View>}
    </ScrollView>
    {capitulo && <View style={styles.rodape}>
      {erroAudio && <Text accessibilityRole="alert" style={styles.mensagem}>Não foi possível reproduzir a narração. Tente novamente.</Text>}
      {!temAudio && <Text style={styles.mensagem}>A narração deste ponto ainda não está disponível.</Text>}
      <View style={styles.controles}>
        <Controle icone="play-skip-back" rotulo="Parte anterior" desabilitado={atual === 0} aoPressionar={() => selecionar(atual - 1)} />
        <Controle principal icone={status.playing ? 'pause' : 'play'} rotulo={status.playing ? 'Pausar narração' : 'Ouvir história'} desabilitado={!temAudio} aoPressionar={alternarNarracao} />
        <Controle icone="play-skip-forward" rotulo="Próxima parte" desabilitado={atual >= capitulos.length - 1} aoPressionar={() => selecionar(atual + 1)} />
      </View>
    </View>}
  </View>;
}

function Controle({ icone, rotulo, desabilitado = false, aoPressionar, principal = false }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={rotulo}
    accessibilityState={{ disabled: Boolean(desabilitado) }} disabled={desabilitado} onPress={aoPressionar}
    style={[styles.controle, principal && styles.principal, desabilitado && styles.desabilitado]}>
    <Ionicons name={icone} size={principal ? 23 : 20} color={principal ? '#082831' : '#a2e5ed'} />
    {principal && <Text style={styles.rotulo}>{rotulo}</Text>}
  </TouchableOpacity>;
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 18 },
  cabecalho: { gap: 5, paddingTop: 6, paddingBottom: 10 },
  local: { color: '#fff', fontSize: 23, lineHeight: 30, fontWeight: '800', textAlign: 'center' },
  contagem: { color: '#9ee5ee', fontSize: 13, textAlign: 'center', fontWeight: '700' },
  scroll: { flex: 1, minHeight: 0 },
  centro: { flexGrow: 1, justifyContent: 'center', paddingVertical: 10 },
  cartao: { width: '100%', paddingVertical: 26, paddingHorizontal: 24, borderRadius: 26, borderWidth: 1, borderColor: '#41626e', backgroundColor: 'rgba(11,38,50,0.95)', gap: 14 },
  periodo: { color: '#9ee5ee', fontSize: 14, fontWeight: '800' },
  titulo: { color: '#fff', fontSize: 26, lineHeight: 33, fontWeight: '800' },
  texto: { color: '#f3fbfc', fontSize: 17, lineHeight: 27 },
  curiosidade: { color: '#b6e8ee', fontSize: 15, lineHeight: 23, borderTopWidth: 1, borderColor: '#41626e', paddingTop: 12 },
  rodape: { paddingTop: 8, paddingBottom: 12 },
  controles: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  controle: { minWidth: 46, minHeight: 48, borderRadius: 25, backgroundColor: '#163d49', alignItems: 'center', justifyContent: 'center' },
  principal: { flexShrink: 1, flexDirection: 'row', gap: 8, backgroundColor: '#8be3ef', paddingHorizontal: 14, paddingVertical: 9 },
  rotulo: { color: '#082831', fontWeight: '800', fontSize: 14, flexShrink: 1 },
  desabilitado: { opacity: 0.35 },
  mensagem: { color: '#ffdab9', fontSize: 13, textAlign: 'center', marginBottom: 7 },
});
