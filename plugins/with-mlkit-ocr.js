// ML Kit text recognition (expo-text-extractor) comes from Google Play Services, which otherwise
// downloads the model only when the first receipt is read. This asks for it at install instead,
// so reading works offline and on the first try.
// https://developers.google.com/ml-kit/vision/text-recognition/v2/android
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = function withMlkitOcr(config) {
  return withAndroidManifest(config, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, 'com.google.mlkit.vision.DEPENDENCIES', 'ocr');
    return config;
  });
};
