// ML Kit text recognition (expo-text-extractor) comes from Google Play Services, which otherwise
// downloads the model only when the first receipt is read. This asks for it at install instead,
// so reading works offline and on the first try.
// https://developers.google.com/ml-kit/vision/text-recognition/v2/android
//
// expo-camera already asks for "barcode_ui" under the same name, so both go in one list and
// tools:replace makes this entry win the manifest merge.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const NAME = 'com.google.mlkit.vision.DEPENDENCIES';

module.exports = function withMlkitOcr(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    manifest.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    app['meta-data'] = (app['meta-data'] ?? []).filter((item) => item.$['android:name'] !== NAME);
    app['meta-data'].push({
      $: { 'android:name': NAME, 'android:value': 'barcode_ui,ocr', 'tools:replace': 'android:value' },
    });
    return config;
  });
};
