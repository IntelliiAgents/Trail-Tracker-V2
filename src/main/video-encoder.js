const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const path = require('path');

ffmpeg.setFfmpegPath(ffmpegStatic);

function encodeVideo(tempDir, outputPath, settings, onProgress) {
  return new Promise((resolve, reject) => {
    const fps = settings.fps || 60;

    ffmpeg()
      .input(path.join(tempDir, 'frame_%04d.png'))
      .inputOptions([`-framerate ${fps}`])
      .videoCodec('libx264')
      .outputOptions([
        '-preset slow',
        '-crf 18',
        '-profile:v high',
        '-level:v 4.2',
        '-pix_fmt yuv420p',
        '-colorspace bt709',
        '-color_trc bt709',
        '-color_primaries bt709',
        '-vf scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-movflags +faststart'
      ])
      .output(outputPath)
      .on('start', (cmd) => {
        console.log('[FFmpeg] Command:', cmd);
      })
      .on('progress', (progress) => {
        if (onProgress) {
          onProgress({
            percent: progress.percent || 0,
            frames: progress.frames || 0,
            currentFps: progress.currentFps || 0
          });
        }
      })
      .on('end', () => {
        console.log('[FFmpeg] Encoding complete:', outputPath);
        resolve(outputPath);
      })
      .on('error', (err, stdout, stderr) => {
        console.error('[FFmpeg] Error:', err.message);
        reject(new Error(`FFmpeg error: ${err.message}\nStderr: ${stderr}`));
      })
      .run();
  });
}

module.exports = { encodeVideo };
