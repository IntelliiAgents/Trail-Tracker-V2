const { ipcMain, dialog, shell } = require('electron');
const Store = require('electron-store');
const { parseGPXFile } = require('./gpx-parser');
const { createJobTempDir, removeTempDir } = require('./temp-manager');
const { encodeVideo } = require('./video-encoder');
const path = require('path');

const store = new Store({ name: 'trail-tracker-settings' });

function registerIpcHandlers() {
  ipcMain.handle('dialog:open-file', async () => {
    const result = await dialog.showOpenDialog({
      filters: [
        { name: 'GPS Files', extensions: ['gpx', 'fit'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });
    if (result.canceled || !result.filePaths.length) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('dialog:save-file', async (event, defaultName) => {
    const result = await dialog.showSaveDialog({
      defaultPath: defaultName || 'trail-flyover.mp4',
      filters: [
        { name: 'MP4 Video', extensions: ['mp4'] }
      ]
    });
    if (result.canceled) return null;
    return result.filePath;
  });

  ipcMain.handle('gpx:parse', async (event, filePath) => {
    return await parseGPXFile(filePath);
  });

  ipcMain.handle('export:create-temp-dir', async () => {
    return await createJobTempDir();
  });

  ipcMain.handle('export:encode-video', async (event, { tempDir, outputPath, settings }) => {
    return await encodeVideo(tempDir, outputPath, settings, (progressData) => {
      event.sender.send('export:progress', progressData);
    });
  });

  ipcMain.handle('export:cleanup', async (event, dirPath) => {
    return await removeTempDir(dirPath);
  });

  ipcMain.handle('export:open-folder', async (event, filePath) => {
    shell.showItemInFolder(filePath);
  });

  ipcMain.handle('settings:get', () => {
    return store.store;
  });

  ipcMain.handle('settings:set', (event, { key, value }) => {
    store.set(key, value);
    return true;
  });
}

module.exports = { registerIpcHandlers };
