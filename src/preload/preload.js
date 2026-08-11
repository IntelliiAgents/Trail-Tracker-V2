const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');

contextBridge.exposeInMainWorld('api', {
  openFile: () => ipcRenderer.invoke('dialog:open-file'),
  saveFile: (defaultName) => ipcRenderer.invoke('dialog:save-file', defaultName),
  parseGPX: (filePath) => ipcRenderer.invoke('gpx:parse', filePath),
  createTempDir: () => ipcRenderer.invoke('export:create-temp-dir'),
  writeFrame: async (dirPath, frameIndex, pngDataUrl) => {
    const base64Data = pngDataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const filename = `frame_${String(frameIndex).padStart(4, '0')}.png`;
    const filePath = `${dirPath}/${filename}`;
    await fs.promises.writeFile(filePath, buffer);
    return filePath;
  },
  encodeVideo: (tempDir, outputPath, settings) => ipcRenderer.invoke('export:encode-video', { tempDir, outputPath, settings }),
  cleanupTempDir: (dirPath) => ipcRenderer.invoke('export:cleanup', dirPath),
  onExportProgress: (callback) => ipcRenderer.on('export:progress', (_, data) => callback(data)),
  removeExportProgressListener: () => ipcRenderer.removeAllListeners('export:progress'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (key, value) => ipcRenderer.invoke('settings:set', { key, value })
});
