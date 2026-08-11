const fs = require('fs');
const path = require('path');
const os = require('os');
const { app } = require('electron');

async function createJobTempDir() {
  const baseTempDir = path.join(app.getPath('temp'), 'trail-tracker-renders');
  await fs.promises.mkdir(baseTempDir, { recursive: true });
  return fs.promises.mkdtemp(path.join(baseTempDir, 'job-'));
}

async function removeTempDir(dirPath, retries = 5, delay = 500) {
  for (let i = 0; i < retries; i++) {
    try {
      await fs.promises.rm(dirPath, { recursive: true, force: true });
      return;
    } catch (err) {
      if ((err.code === 'EBUSY' || err.code === 'EPERM') && i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw err;
      }
    }
  }
}

async function cleanOrphanedTempDirs(maxAgeMs = 24 * 60 * 60 * 1000) {
  try {
    const baseTempDir = path.join(app.getPath('temp'), 'trail-tracker-renders');
    if (!fs.existsSync(baseTempDir)) return;
    
    const entries = await fs.promises.readdir(baseTempDir, { withFileTypes: true });
    const now = Date.now();
    
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const dirPath = path.join(baseTempDir, entry.name);
        try {
          const stats = await fs.promises.stat(dirPath);
          if (now - stats.mtimeMs > maxAgeMs) {
            await removeTempDir(dirPath);
          }
        } catch (err) {
          console.error(`Failed to clean orphaned directory ${dirPath}:`, err);
        }
      }
    }
  } catch (err) {
    console.error('Failed to clean orphaned temp dirs:', err);
  }
}

module.exports = {
  createJobTempDir,
  removeTempDir,
  cleanOrphanedTempDirs
};
