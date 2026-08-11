/**
 * @type {import('electron-builder').Configuration}
 */
module.exports = {
  appId: 'com.trailtracker.app',
  productName: 'Trail Tracker',
  directories: {
    output: 'release',
  },
  files: [
    'src/main/**/*',
    'src/preload/**/*',
    'dist/renderer/**/*',
    'node_modules/**/*',
    'package.json',
  ],
  extraResources: [
    {
      from: 'node_modules/ffmpeg-static',
      to: 'ffmpeg-static',
      filter: ['**/*'],
    },
  ],
  win: {
    target: 'nsis',
    icon: null,
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
};
