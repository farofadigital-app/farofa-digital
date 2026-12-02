// O AsyncStorage nativo não existe no jest: usa o mock oficial da lib.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
