import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Text from './AppText';
import { api } from '../services/api';

/** @param {import('expo-image-picker').ImagePickerAsset} item */
async function reduzir(item) {
  const editor = ImageManipulator.manipulate(item.uri);
  try {
    if (Math.max(item.width, item.height) > 512) {
      editor.resize(item.width >= item.height ? { width: 512 } : { height: 512 });
    }
    const imagem = await editor.renderAsync();
    try {
      const foto = await imagem.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
      if (!foto.base64) throw new Error('Não foi possível preparar a foto.');
      return foto;
    } finally { imagem.release(); }
  } finally { editor.release(); }
}

export default function ProfileAvatar({ nome }) {
  const [uri, setUri] = useState(null);
  const [configurado, setConfigurado] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const ocupado = useRef(false);

  useEffect(() => {
    let ativo = true;
    api.fotoPerfil().then(r => {
      if (ativo) { setUri(r.imagem); setConfigurado(r.driveConfigurado); }
    }).catch(() => { if (ativo) setErro('Não foi possível carregar a foto de perfil.'); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  async function escolher() {
    if (configurado === false || ocupado.current) return;
    ocupado.current = true;
    setErro('');
    setSalvando(true);
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1],
      });
      if (resultado.canceled) return;
      const foto = await reduzir(resultado.assets[0]);
      await api.salvarFotoPerfil(foto.base64);
      setUri(foto.uri);
      setConfigurado(true);
    } catch (e) {
      if (e.status === 503 && e.message.includes('ainda não está conectado')) setConfigurado(false);
      else setErro(e.message || 'Não foi possível enviar a foto de perfil.');
    } finally { ocupado.current = false; setSalvando(false); }
  }

  return <View style={styles.grupo}>
    <View style={styles.avatar}>
      {uri ? <Image source={{ uri }} style={styles.foto} resizeMode="cover" accessibilityLabel={`Foto de perfil de ${nome}`}
        onError={() => { setUri(null); setErro('Não foi possível exibir a foto de perfil.'); }} />
        : <Ionicons name="person" size={46} color="#fff" />}
    </View>
    <TouchableOpacity style={styles.botao} onPress={escolher} accessibilityRole="button"
      accessibilityState={{ disabled: carregando || salvando || configurado === false, busy: salvando }}
      disabled={carregando || salvando || configurado === false}>
      {carregando || salvando ? <ActivityIndicator color="#007d95" size="small" /> : <Ionicons name="camera-outline" size={18} color="#007d95" />}
      <Text style={styles.botaoTexto}>{salvando ? 'Enviando foto…' : uri ? 'Alterar foto' : 'Adicionar foto'}</Text>
    </TouchableOpacity>
    {configurado === false && <Text style={styles.aviso}>O envio de fotos ainda não está conectado ao Google Drive.</Text>}
    {Boolean(erro) && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  grupo: { alignItems: 'center', gap: 8, width: '100%' },
  avatar: { width: 98, height: 98, borderRadius: 49, backgroundColor: '#0097b2', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: '100%', height: '100%' },
  botao: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 },
  botaoTexto: { color: '#007d95', fontSize: 14, fontWeight: '700' },
  aviso: { color: '#526e77', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  erro: { color: '#9d3040', fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
