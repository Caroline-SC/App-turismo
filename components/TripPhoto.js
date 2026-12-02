import { Image, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function TripPhoto({ foto, nome }) {
  return <View style={styles.moldura}>
    {foto.source
      ? <Image key={foto.key} source={foto.source} onError={foto.aoErro} resizeMode="cover" accessibilityLabel={`Foto de ${nome}`} style={styles.imagem} />
      : <Ionicons name="image-outline" size={28} color="#397b89" />}
  </View>;
}

const styles = StyleSheet.create({
  moldura: { height: 145, borderRadius: 13, backgroundColor: '#e4f2f5', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imagem: { width: '100%', height: '100%' },
});
