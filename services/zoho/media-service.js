import fs from 'fs';
import path from 'path';
import config from '../../server-configs.js';
import authService from './auth-service.js';
import logger from '../../utils/logger.js';

export const mediaService = {
  uploadProductRender: async (productId, renderImageName) => {
    const renderPath = path.join(config.paths.generated, renderImageName);
    
    if (!fs.existsSync(renderPath)) {
      throw new Error(`Render image not found locally: ${renderPath}`);
    }

    if (config.zoho.useMock || !authService.isConnected()) {
      logger.info(`Simulating render upload to Zoho Commerce for product ${productId}`);
      // Simulate network latency
      await new Promise(resolve => setTimeout(resolve, 1500));
      return {
        zohoAttachmentId: `zoho_att_render_${Math.floor(Math.random() * 1000000)}`,
        zohoProductUrl: `https://commerce.zoho.com/api/v1/products/${productId}/images`,
        uploadedAt: new Date().toISOString(),
        mock: true
      };
    }

    try {
      const accessToken = await authService.getAccessToken();
      const tokens = authService.getTokens();
      const orgId = tokens?.organization_id;

      if (!accessToken || !orgId) {
        throw new Error('Not authenticated with Zoho Commerce. Connection required.');
      }

      // Read image file as buffer
      const fileBuffer = fs.readFileSync(renderPath);
      
      // Construct native Zoho FormData request
      const formData = new FormData();
      const blob = new Blob([fileBuffer], { type: 'image/png' });
      formData.append('file', blob, renderImageName);
      formData.append('is_primary', 'false');

      const response = await fetch(`${config.zoho.apiUrl}/products/${productId}/images?organization_id=${orgId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Zoho-oauthtoken ${accessToken}`
        },
        body: formData
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload image to Zoho Commerce');
      }

      logger.info(`Successfully uploaded rendering ${renderImageName} to Zoho Commerce Product: ${productId}`);
      return {
        zohoAttachmentId: data.image_id || `zoho_att_id_${Date.now()}`,
        zohoProductUrl: data.image_url || '',
        uploadedAt: new Date().toISOString(),
        mock: false
      };
    } catch (error) {
      logger.error(`Error uploading render to Zoho Commerce for product ${productId}`, error);
      throw error;
    }
  }
};

export default mediaService;
