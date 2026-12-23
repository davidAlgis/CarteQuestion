// Allège l'APK : pas de décodeurs GIF/WebP (inutilisés), textes système en fr/en seulement.
const { withGradleProperties, withAppBuildGradle } = require('expo/config-plugins');
module.exports = (config) => {
  config = withGradleProperties(config, (c) => {
    const set = { 'expo.gif.enabled': 'false', 'expo.webp.enabled': 'false', 'expo.webp.animated': 'false', 'org.gradle.jvmargs': '-Xmx2560m -XX:MaxMetaspaceSize=768m', 'org.gradle.workers.max': '3' };
    c.modResults = c.modResults.filter((p) => !(p.type === 'property' && p.key in set));
    for (const [key, value] of Object.entries(set)) c.modResults.push({ type: 'property', key, value });
    return c;
  });
  return withAppBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('localeFilters')) {
      const next = c.modResults.contents.replace(/^android \{\n/m, "android {\n    androidResources { localeFilters += ['fr', 'en'] }\n");
      if (next === c.modResults.contents) throw new Error('plugin-leger : bloc android introuvable');
      c.modResults.contents = next;
    }
    return c;
  });
};
