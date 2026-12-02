import { useCallback, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAnimationValue } from '../hooks/useAnimationValue';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const xDaParada = indice => indice % 2 === 0 ? 14 : 40;
export const yDoMarcador = 32;

export function usePosicoesDasParadas() {
  const [posicoes, setPosicoes] = useState({});
  const medir = (indice, y) => setPosicoes(atuais =>
    atuais[indice] === y ? atuais : { ...atuais, [indice]: y });
  return { posicoes, medir };
}

export default function TripTimeline({ posicoes, quantidade }) {
  const reduzido = useReducedMotion();
  const progresso = useAnimationValue(0);
  const caminho = useMemo(() => {
    const pontos = Array.from({ length: quantidade }, (_, indice) => ({
      x: xDaParada(indice), y: posicoes[indice] + yDoMarcador,
    }));
    if (pontos.length < 2 || pontos.some((p, i) => !Number.isFinite(p.y) || (i > 0 && p.y <= pontos[i - 1].y))) return [];
    const vertices = [pontos[0]];
    for (let i = 1; i < pontos.length; i++) {
      const anterior = pontos[i - 1], proximo = pontos[i];
      const meio = (anterior.y + proximo.y) / 2;
      const desvio = Math.min(22, (proximo.y - anterior.y) / 4);
      vertices.push({ x: anterior.x, y: meio - desvio }, { x: proximo.x, y: meio + desvio }, proximo);
    }
    return vertices;
  }, [posicoes, quantidade]);

  const pronto = caminho.length > 1;
  useFocusEffect(useCallback(() => {
    if (!pronto || reduzido !== false) return;
    progresso.setValue(0);
    const animacao = Animated.loop(Animated.timing(progresso, {
      toValue: 1, duration: Math.max(2200, (quantidade - 1) * 1200),
      easing: Easing.linear, useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    }));
    animacao.start();
    return () => animacao.stop();
  }, [progresso, pronto, quantidade, reduzido]));

  if (!pronto) return null;
  const { y: topo } = caminho[0];
  const altura = caminho.at(-1).y - topo;
  const partes = caminho.map(p => (p.y - topo) / altura);
  return <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    {caminho.slice(1).map((ponto, i) => {
      const anterior = caminho[i], dx = ponto.x - anterior.x, dy = ponto.y - anterior.y;
      const comprimento = Math.hypot(dx, dy);
      return <View key={i} style={[styles.traco, {
        left: (anterior.x + ponto.x - comprimento) / 2,
        top: (anterior.y + ponto.y) / 2 - 1.5,
        width: comprimento + 1,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }]} />;
    })}
    {reduzido === false && <Animated.View style={[styles.ponto, {
      transform: [
        { translateX: progresso.interpolate({ inputRange: partes, outputRange: caminho.map(p => p.x - 5) }) },
        { translateY: progresso.interpolate({ inputRange: partes, outputRange: caminho.map(p => p.y - 5) }) },
      ],
    }]} />}
  </View>;
}

const styles = StyleSheet.create({
  traco: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: '#97cbd5' },
  ponto: { position: 'absolute', left: 0, top: 0, width: 10, height: 10, borderRadius: 5, backgroundColor: '#00788c', borderWidth: 1, borderColor: '#fff' },
});
