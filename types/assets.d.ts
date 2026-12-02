declare module '*.png' {
  const image: import('react-native').ImageSourcePropType;
  export = image;
}

declare module '*.mp3' {
  const audio: number;
  export = audio;
}
