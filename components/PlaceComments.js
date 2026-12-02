import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, Keyboard, KeyboardAvoidingView,
  Platform, StyleSheet, TextInput, TouchableOpacity, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Text from './AppText';
import { api } from '../services/api';
import { combinarComentarios } from '../services/comments';

const MARINHO = '#153c46';
const AZUL = '#007d95';
const LIMITE_FOTOS = 3;
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

/** @param {import('expo-image-picker').ImagePickerAsset} asset */
async function prepararFoto(asset) {
  const editor = ImageManipulator.manipulate(asset.uri);
  try {
    if (Math.max(asset.width, asset.height) > 1440) {
      editor.resize(asset.width >= asset.height ? { width: 1440 } : { height: 1440 });
    }
    const renderizada = await editor.renderAsync();
    try {
      const foto = await renderizada.saveAsync({ format: SaveFormat.JPEG, compress: 0.78, base64: true });
      if (!foto.base64 || foto.base64.length > 1_740_000) throw new Error('A foto ficou grande demais. Escolha outra imagem.');
      return { uri: foto.uri, base64: foto.base64 };
    } finally { renderizada.release(); }
  } finally { editor.release(); }
}

export default function PlaceComments({ local }) {
  const [comentarios, setComentarios] = useState([]);
  const [proxima, setProxima] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [escrevendo, setEscrevendo] = useState(false);
  const [curtindo, setCurtindo] = useState(null);
  const [publicando, setPublicando] = useState(false);
  const operacao = useRef(false);
  const lista = useRef(null);

  useEffect(() => {
    let ativo = true;
    api.comentarios(local.id).then(r => {
      if (!ativo) return;
      setComentarios(r.comentarios);
      setProxima(r.proximaPagina);
    }).catch(e => { if (ativo) setErro(e.message); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [local.id, tentativa]);

  async function mostrarMais() {
    if (operacao.current || !proxima) return;
    operacao.current = true;
    setCarregando(true);
    setErro('');
    try {
      const r = await api.comentarios(local.id, proxima);
      setComentarios(atuais => combinarComentarios(atuais, r.comentarios));
      setProxima(r.proximaPagina);
    } catch (e) { setErro(e.message); }
    finally { operacao.current = false; setCarregando(false); }
  }

  async function curtir(comentario) {
    if (operacao.current || carregando) return;
    operacao.current = true;
    setCurtindo(comentario.id);
    setErro('');
    try {
      const r = await api.curtirComentario(local.id, comentario.id, !comentario.curtido);
      setComentarios(atuais => combinarComentarios(atuais, [{ id: comentario.id, curtido: r.curtido, totalCurtidas: r.totalCurtidas }]));
    } catch (e) { setErro(e.message); }
    finally { operacao.current = false; setCurtindo(null); }
  }

  async function publicar(conteudo) {
    if (operacao.current) return;
    operacao.current = true;
    setPublicando(true);
    try {
      const r = await api.publicarComentario(local.id, conteudo);
      setComentarios(atuais => combinarComentarios(atuais, [r.comentario]));
      setEscrevendo(false);
      Keyboard.dismiss();
    } finally { operacao.current = false; setPublicando(false); }
  }

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.pagina}>
    <FlatList ref={lista} data={comentarios} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.lista} initialNumToRender={6}
      ListHeaderComponent={<View style={styles.cabecalho}>
        <Text accessibilityRole="header" style={styles.titulo}>Comentários</Text>
        <Text style={styles.local}>{local.nome}</Text>
        {escrevendo ? <Formulario aoPublicar={publicar} publicando={publicando} ocupado={Boolean(curtindo || carregando)} aoCancelar={() => setEscrevendo(false)} />
          : <Botao icone="create-outline" texto="Escrever comentário" aoPressionar={() => {
            setEscrevendo(true);
            lista.current?.scrollToOffset({ offset: 0, animated: true });
          }} />}
        {comentarios.length > 0 && <Text style={styles.ordem}>Mais curtidos primeiro</Text>}
        {Boolean(erro) && !proxima && <View style={styles.feedback}>
          <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>
          <Botao icone="refresh-outline" texto="Atualizar comentários" aoPressionar={() => {
            setErro(''); setCarregando(true); setTentativa(n => n + 1);
          }} secundario />
        </View>}
      </View>}
      ListEmptyComponent={!carregando && !erro ? <View style={styles.vazio}>
        <Ionicons name="chatbubbles-outline" size={31} color={AZUL} />
        <Text style={styles.local}>Ainda não há comentários sobre este ponto.</Text>
      </View> : null}
      renderItem={({ item }) => <Cartao comentario={item} pontoId={local.id}
        ocupado={Boolean(curtindo || publicando || carregando)} aoCurtir={() => curtir(item)} />}
      ListFooterComponent={<View style={styles.rodape}>
        {carregando ? <ActivityIndicator color={AZUL} accessibilityLabel="Carregando comentários" />
          : proxima && <>
            {Boolean(erro) && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
            <Botao icone="chevron-down-outline" texto="Carregar mais comentários" aoPressionar={mostrarMais} desabilitado={Boolean(curtindo || publicando)} secundario />
          </>}
      </View>}
    />
  </KeyboardAvoidingView>;
}

function Formulario({ aoPublicar, aoCancelar, publicando, ocupado }) {
  const [texto, setTexto] = useState('');
  const [dica, setDica] = useState('');
  const [temDica, setTemDica] = useState(false);
  const [fotos, setFotos] = useState([]);
  const [anexando, setAnexando] = useState(false);
  const [erro, setErro] = useState('');
  const bloqueado = publicando || anexando;

  async function anexar() {
    setAnexando(true);
    setErro('');
    try {
      const vagas = LIMITE_FOTOS - fotos.length;
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsMultipleSelection: vagas > 1, selectionLimit: vagas,
      });
      if (resultado.canceled) return;
      if (resultado.assets.length > vagas) throw new Error('Você pode anexar até 3 fotos por comentário.');
      const preparadas = [];
      for (const asset of resultado.assets) preparadas.push(await prepararFoto(asset));
      setFotos(atuais => [...atuais, ...preparadas]);
    } catch (e) {
      setErro(e instanceof Error && /demais|anexar/.test(e.message) ? e.message : 'Não foi possível abrir a foto. Escolha outra imagem.');
    } finally { setAnexando(false); }
  }

  async function enviar() {
    if (!texto.trim() || bloqueado || ocupado) return;
    setErro('');
    try {
      await aoPublicar({ texto: texto.trim(), dica: temDica ? dica.trim() : '', fotos: fotos.map(f => f.base64) });
    } catch (e) { setErro(e.message); }
  }

  return <View style={styles.formulario}>
    <Text style={styles.rotulo}>Seu comentário · obrigatório</Text>
    <TextInput value={texto} onChangeText={setTexto} editable={!bloqueado} accessibilityLabel="Seu comentário, obrigatório"
      placeholder="Conte como foi sua visita" placeholderTextColor="#6c858b" multiline maxLength={1000} style={[styles.input, styles.inputTexto]} />
    <View style={styles.acoes}>
      <Botao icone={temDica ? 'bulb' : 'bulb-outline'} texto={temDica ? 'Ocultar dica' : 'Adicionar dica'} aoPressionar={() => setTemDica(v => !v)} desabilitado={bloqueado} secundario />
      <Botao icone="images-outline" texto={anexando ? 'Preparando fotos…' : `Anexar fotos (${fotos.length}/3)`}
        aoPressionar={anexar} desabilitado={bloqueado || fotos.length >= LIMITE_FOTOS} secundario />
    </View>
    {temDica && <View style={styles.dica}>
      <View style={styles.acoes}><Ionicons name="bulb" size={20} color="#855600" /><Text style={styles.dicaRotulo}>Sua dica · opcional</Text></View>
      <TextInput value={dica} onChangeText={setDica} editable={!bloqueado} accessibilityLabel="Sua dica, opcional"
        placeholder="O que ajudaria quem vai visitar?" placeholderTextColor="#755e3b" multiline maxLength={300} style={[styles.input, styles.inputDica]} />
    </View>}
    {fotos.length > 0 && <View style={styles.acoes}>{fotos.map((foto, i) => <View key={i} style={styles.previa}>
      <Image source={{ uri: foto.uri }} style={styles.previaImagem} accessibilityLabel={`Foto ${i + 1} selecionada`} />
      <TouchableOpacity style={styles.remover} onPress={() => setFotos(atuais => atuais.filter((_, posicao) => posicao !== i))}
        accessibilityRole="button" accessibilityLabel={`Remover a foto ${i + 1}`} disabled={bloqueado}>
        <Ionicons name="close" size={20} color="#fff" />
      </TouchableOpacity>
    </View>)}</View>}
    {Boolean(erro) && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
    <View style={styles.acoes}>
      <Botao texto="Cancelar" aoPressionar={aoCancelar} desabilitado={bloqueado} secundario />
      <Botao icone="send-outline" texto={publicando ? 'Publicando…' : 'Publicar comentário'}
        aoPressionar={enviar} desabilitado={!texto.trim() || bloqueado || ocupado} />
    </View>
  </View>;
}

function Cartao({ comentario, pontoId, ocupado, aoCurtir }) {
  const data = new Date(comentario.criadoEm);
  return <View style={styles.cartao}>
    <View style={styles.meta}><Text style={styles.autor}>{comentario.autorNome}</Text>
      {Number.isFinite(data.getTime()) && <Text style={styles.data}>{dataCurta.format(data)}</Text>}
    </View>
    <Text style={styles.texto}>{comentario.texto}</Text>
    {Boolean(comentario.dica) && <View style={styles.dica}>
      <View style={styles.acoes}><Ionicons name="bulb" size={20} color="#855600" /><Text style={styles.dicaRotulo}>Dica</Text></View>
      <Text style={styles.dicaTexto}>{comentario.dica}</Text>
    </View>}
    {Array.from({ length: comentario.totalFotos || 0 }, (_, i) => <Image key={i}
      source={{ uri: api.fotoComentario(pontoId, comentario.id, i) }} style={styles.imagem}
      resizeMode="contain" accessibilityLabel={`Foto ${i + 1} do comentário de ${comentario.autorNome}`} />)}
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={comentario.curtido ? 'Remover curtida' : 'Curtir comentário'}
      accessibilityState={{ selected: comentario.curtido, disabled: ocupado }} disabled={ocupado} onPress={aoCurtir}
      style={[styles.curtida, comentario.curtido && styles.curtidaAtiva]}>
      <Ionicons name={comentario.curtido ? 'heart' : 'heart-outline'} size={20} color={comentario.curtido ? '#b52e58' : AZUL} />
      <Text style={styles.rotulo}>{comentario.totalCurtidas} {comentario.totalCurtidas === 1 ? 'curtida' : 'curtidas'}</Text>
    </TouchableOpacity>
  </View>;
}

/** @param {{icone?: import('react').ComponentProps<typeof Ionicons>['name'], texto: string, aoPressionar: () => void, desabilitado?: boolean, secundario?: boolean}} props */
function Botao({ icone, texto, aoPressionar, desabilitado = false, secundario = false }) {
  const cor = secundario ? AZUL : '#ffffff';
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: desabilitado }} disabled={desabilitado}
    onPress={aoPressionar} style={[styles.botao, secundario && styles.botaoSecundario, desabilitado && styles.desabilitado]}>
    {Boolean(icone) && <Ionicons name={icone} size={18} color={cor} />}
    <Text style={[styles.botaoTexto, { color: cor }]}>{texto}</Text>
  </TouchableOpacity>;
}

const styles = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: '#f2f8f9' },
  lista: { paddingHorizontal: 18, paddingVertical: 20, alignSelf: 'center', width: '100%', maxWidth: 740, gap: 12 },
  cabecalho: { gap: 10, marginBottom: 5 },
  titulo: { fontSize: 29, lineHeight: 36, fontWeight: '800', color: MARINHO },
  local: { fontSize: 14, lineHeight: 21, color: '#526e77' },
  ordem: { color: '#526e77', fontSize: 13, fontWeight: '700', paddingTop: 5 },
  cartao: { backgroundColor: '#fff', borderRadius: 19, borderWidth: 1, borderColor: '#d7e8eb', padding: 16, gap: 11 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  autor: { color: MARINHO, fontSize: 16, fontWeight: '800', flexShrink: 1 },
  data: { fontSize: 12, color: '#526e77' },
  texto: { color: '#284d59', fontSize: 15, lineHeight: 23 },
  dica: { backgroundColor: '#fff3c7', borderColor: '#f4dc90', borderWidth: 1, borderRadius: 13, padding: 12, gap: 6 },
  dicaRotulo: { color: '#704800', fontSize: 14, fontWeight: '800' },
  dicaTexto: { color: '#664504', fontSize: 14, lineHeight: 21 },
  imagem: { width: '100%', height: 220, borderRadius: 12, backgroundColor: '#e7f1f3' },
  curtida: { minHeight: 44, paddingHorizontal: 12, borderRadius: 22, gap: 7, backgroundColor: '#e9f5f7', flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  curtidaAtiva: { backgroundColor: '#fdeaf1' },
  formulario: { backgroundColor: '#fff', borderColor: '#d7e8eb', borderWidth: 1, borderRadius: 18, gap: 12, padding: 15 },
  rotulo: { color: MARINHO, fontSize: 13, fontWeight: '700' },
  input: { padding: 10, borderWidth: 1, borderColor: '#c6dee3', borderRadius: 12, color: MARINHO, fontSize: 15, lineHeight: 22, textAlignVertical: 'top' },
  inputTexto: { minHeight: 92, backgroundColor: '#f8fbfb' },
  inputDica: { minHeight: 64, borderColor: '#d6b762', backgroundColor: '#fff9e5', color: '#664504' },
  acoes: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  botao: { backgroundColor: AZUL, minHeight: 44, borderRadius: 24, alignSelf: 'flex-start', paddingHorizontal: 15, paddingVertical: 9,
    flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: '100%' },
  botaoSecundario: { backgroundColor: '#e5f2f5' },
  botaoTexto: { fontSize: 14, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  desabilitado: { opacity: 0.46 },
  previa: { width: 78, height: 78 },
  previaImagem: { width: '100%', height: '100%', borderRadius: 12 },
  remover: { position: 'absolute', right: 0, top: 0, backgroundColor: '#274751', borderRadius: 20, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  vazio: { padding: 24, backgroundColor: '#e8f3f5', borderRadius: 17, alignItems: 'center', gap: 8 },
  erro: { color: '#9d3040', fontSize: 14, lineHeight: 21 },
  feedback: { gap: 7 },
  rodape: { paddingTop: 8, gap: 7 },
});
