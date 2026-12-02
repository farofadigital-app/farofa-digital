import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// Foto do prato feito em casa: camera ou galeria, sem obrigar permissao dupla.
async function tirarFoto() {
  try {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) return null;
    const res = await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true, aspect: [4, 3] });
    return res.canceled ? null : res.assets[0].uri;
  } catch (erro) {
    return null;
  }
}

async function pegarDaGaleria() {
  try {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3]
    });
    return res.canceled ? null : res.assets[0].uri;
  } catch (erro) {
    return null;
  }
}

export function escolherFotoPrato() {
  return new Promise((resolve) => {
    Alert.alert('Foto do prato', 'De onde vem a foto?', [
      { text: 'Câmera', onPress: () => tirarFoto().then(resolve) },
      { text: 'Galeria', onPress: () => pegarDaGaleria().then(resolve) },
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(null) }
    ]);
  });
}
