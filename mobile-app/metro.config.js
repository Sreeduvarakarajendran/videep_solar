const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Ensure Metro resolves CommonJS extensions correctly for Firebase SDK
config.resolver.sourceExts.push('cjs');

module.exports = config;
