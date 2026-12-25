// Native libraries the app must NOT link into the Android/iOS build.
// Reanimated (and its Worklets runtime) is only pulled in indirectly by navigation packages;
// the app's code never uses it, and leaving it out removes a common cause of APKs closing at launch.
module.exports = {
  dependencies: {
    'react-native-reanimated': { platforms: { android: null, ios: null } },
    'react-native-worklets': { platforms: { android: null, ios: null } },
  },
};
