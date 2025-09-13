const pino = require('pino');
const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

const errorLogPath = path.join(logDir, 'errors.log');

const logger = pino({
  level: 'trace', // Nivel mínimo para la consola
  transport: {
    targets: [
      {
        level: 'trace',
        target: 'pino-pretty',
        options: {
          colorize: true,
          errorProps: 'stack,message',
        },
      },
      {
        level: 'error',
        target: 'pino/file',
        options: { destination: errorLogPath, mkdir: true },
      },
    ]
  },
});

module.exports = logger;