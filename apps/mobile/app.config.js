// Adds build-time settings on top of app.json. Only public values belong here.
// A Google Maps key is restricted to this app's package and signing certificate in Google Cloud,
// so it is safe to ship inside the APK. Without one, the Map tab shows a list instead of crashing.
module.exports = ({ config }) => {
  const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY?.trim();
  return {
    ...config,
    android: {
      ...config.android,
      ...(mapsKey ? { config: { ...(config.android?.config ?? {}), googleMaps: { apiKey: mapsKey } } } : {}),
    },
    extra: { ...(config.extra ?? {}), hasGoogleMapsKey: Boolean(mapsKey) },
  };
};
