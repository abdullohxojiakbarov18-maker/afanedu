const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  PORT: Number(process.env.PORT) || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'studyabroad_dev_secret_key_change_in_production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  TELEGRAM_BOT_TOKEN: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
  ADMIN_TELEGRAM_CHAT_ID: (process.env.ADMIN_TELEGRAM_CHAT_ID || '').trim(),
  MINI_APP_URL: (process.env.MINI_APP_URL || '').trim(),
  NODE_ENV: process.env.NODE_ENV || 'development',
  UPLOADS_DIR: path.resolve(__dirname, '../../uploads'),
  DATA_FILE: path.resolve(__dirname, './db.json'),
};

module.exports = env;

