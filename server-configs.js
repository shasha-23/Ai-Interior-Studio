import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Configure dotenv
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',
  zoho: {
    clientId: process.env.ZOHO_CLIENT_ID || '',
    clientSecret: process.env.ZOHO_CLIENT_SECRET || '',
    redirectUri: process.env.ZOHO_REDIRECT_URI || 'http://localhost:3000/api/zoho/callback',
    accountsUrl: process.env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.com',
    apiUrl: process.env.ZOHO_API_URL || 'https://commerce.zoho.com/api/v1',
    useMock: !process.env.ZOHO_CLIENT_ID || !process.env.ZOHO_CLIENT_SECRET
  },
  pollinations: {
    apiUrl: process.env.POLLINATIONS_API_URL || 'https://image.pollinations.ai'
  },
  defaults: {
    style: process.env.DEFAULT_STYLE || 'Scandinavian',
    roomType: process.env.DEFAULT_ROOM_TYPE || 'Living Room'
  },
  paths: {
    root: __dirname,
    storage: path.join(__dirname, 'storage'),
    uploads: path.join(__dirname, 'storage', 'uploads'),
    generated: path.join(__dirname, 'storage', 'generated'),
    temp: path.join(__dirname, 'storage', 'temp'),
    public: path.join(__dirname, 'public')
  }
};

export default config;
