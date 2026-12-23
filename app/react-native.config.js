// Sur téléphone, les dessins sont des images : le moteur SVG n'est utile qu'au web.
module.exports = { dependencies: { 'react-native-svg': { platforms: { android: null, ios: null } } } };
