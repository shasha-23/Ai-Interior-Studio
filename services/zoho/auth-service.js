import fs from 'fs';
import path from 'path';
import config from '../../server-configs.js';
import logger from '../../utils/logger.js';

const TOKENS_PATH = path.join(config.paths.storage, 'zoho-tokens.json');

export const authService = {
  getAuthUrl: () => {
    if (config.zoho.useMock) {
      // Direct local mock callback path for instant connectivity
      return `http://localhost:${config.port}/api/zoho/callback?code=mock_authorization_code`;
    }

    const params = new URLSearchParams({
      client_id: config.zoho.clientId,
      response_type: 'code',
      scope: 'ZohoCommerce.products.READ ZohoCommerce.products.UPDATE ZohoCommerce.settings.READ',
      redirect_uri: config.zoho.redirectUri,
      access_type: 'offline',
      prompt: 'consent'
    });

    return `${config.zoho.accountsUrl}/oauth/v2/auth?${params.toString()}`;
  },

  handleCallback: async (code) => {
    if (config.zoho.useMock || code === 'mock_authorization_code') {
      logger.info('Simulating Zoho Commerce OAuth Callback (Mock Mode Enabled)');
      const mockTokens = {
        access_token: 'mock_access_token_123456',
        refresh_token: 'mock_refresh_token_789101',
        expires_at: Date.now() + 3600 * 1000, // 1 hour
        organization_id: 'mock_org_667788',
        organization_name: 'Zoho Interior Studio (Mock Org)'
      };
      fs.writeFileSync(TOKENS_PATH, JSON.stringify(mockTokens, null, 2));
      return mockTokens;
    }

    try {
      const response = await fetch(`${config.zoho.accountsUrl}/oauth/v2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: config.zoho.clientId,
          client_secret: config.zoho.clientSecret,
          redirect_uri: config.zoho.redirectUri,
          grant_type: 'authorization_code'
        })
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const tokens = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || '',
        expires_at: Date.now() + (data.expires_in * 1000),
        organization_id: '',
        organization_name: ''
      };

      // Store tokens
      fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
      logger.info('Zoho OAuth Access Tokens successfully saved');
      
      // Let's populate organization details as well
      await authService.fetchAndStoreOrgDetails(tokens.access_token);
      
      return tokens;
    } catch (error) {
      logger.error('Failed to handle Zoho OAuth Callback', error);
      throw error;
    }
  },

  fetchAndStoreOrgDetails: async (accessToken) => {
    try {
      const response = await fetch(`${config.zoho.apiUrl}/organizations`, {
        headers: {
          'Authorization': `Zoho-oauthtoken ${accessToken}`
        }
      });
      const data = await response.json();
      
      if (data.organizations && data.organizations.length > 0) {
        const org = data.organizations[0];
        const tokens = authService.getTokens();
        if (tokens) {
          tokens.organization_id = org.organization_id;
          tokens.organization_name = org.organization_name;
          fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
          logger.info(`Associated tokens with Zoho Org: ${org.organization_name}`);
        }
      }
    } catch (err) {
      logger.warn('Failed to retrieve Zoho Org details, continuing with blank settings', err);
    }
  },

  getTokens: () => {
    if (!fs.existsSync(TOKENS_PATH)) return null;
    try {
      return JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf-8'));
    } catch (e) {
      return null;
    }
  },

  isConnected: () => {
    const tokens = authService.getTokens();
    return !!(tokens && tokens.access_token);
  },

  disconnect: () => {
    if (fs.existsSync(TOKENS_PATH)) {
      fs.unlinkSync(TOKENS_PATH);
    }
    logger.info('Zoho Commerce connection disconnected');
  },

  getAccessToken: async () => {
    const tokens = authService.getTokens();
    if (!tokens) return null;

    // Check expiration (with a 5 min buffer)
    if (Date.now() + 300000 < tokens.expires_at) {
      return tokens.access_token;
    }

    // Attempt token refresh
    return authService.refreshAccessToken(tokens.refresh_token);
  },

  refreshAccessToken: async (refreshToken) => {
    if (config.zoho.useMock) {
      const tokens = authService.getTokens();
      if (tokens) {
        tokens.expires_at = Date.now() + 3600 * 1000;
        fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
        return tokens.access_token;
      }
      return null;
    }

    if (!refreshToken) {
      logger.error('Cannot refresh Zoho token: missing refresh token');
      authService.disconnect();
      return null;
    }

    try {
      const response = await fetch(`${config.zoho.accountsUrl}/oauth/v2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          refresh_token: refreshToken,
          client_id: config.zoho.clientId,
          client_secret: config.zoho.clientSecret,
          grant_type: 'refresh_token'
        })
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      const tokens = authService.getTokens() || {};
      tokens.access_token = data.access_token;
      tokens.expires_at = Date.now() + (data.expires_in * 1000);

      fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
      logger.info('Zoho OAuth Token successfully refreshed');
      return tokens.access_token;
    } catch (error) {
      logger.error('Failed to refresh Zoho Access Token', error);
      // Invalidate credentials on fatal refresh failure
      authService.disconnect();
      return null;
    }
  },

  getOrganizationDetails: async () => {
    const tokens = authService.getTokens();
    if (!tokens) return null;
    return {
      organizationId: tokens.organization_id || 'mock_org_667788',
      organizationName: tokens.organization_name || 'Zoho Interior Studio (Mock Org)',
      isConnected: true,
      clientId: config.zoho.clientId || 'Dev Mock Mode',
      env: config.env
    };
  }
};

export default authService;
