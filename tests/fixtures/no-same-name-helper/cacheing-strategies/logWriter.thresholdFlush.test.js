// Fixture for no-same-name-helper: cacheing-strategies/test/logWriter.thresholdFlush.test.js:4.
function makeWriter(bufferSize = 5, flushIntervalMs = 60000, writeCapacity = 4, writeThreshold = 0.75) {
  const written = [];
  const writeBuffer = new ThresholdFlushBuffer(
    (items) => items.forEach((item) => written.push(item)),
    { capacity: writeCapacity, threshold: writeThreshold },
  );
  const logWriter = new LogWriter('app.log', {
    bufferSize,
    flushIntervalMs,
    writer: (filePath, data) => writeBuffer.add({ filePath, data }),
  });
  return { logWriter, writeBuffer, written };
}
