import fs from 'fs';
import path from 'path';
import config from '../../server-configs.js';
import logger from '../../utils/logger.js';

export const pollinationsClient = {
  generateImage: async (prompt, options = {}) => {
    const width = options.width || 1024;
    const height = options.height || 768;
    const seed = options.seed !== undefined ? options.seed : Math.floor(Math.random() * 1000000);
    const model = options.model || 'flux'; // Flux is excellent for detailed interior lighting and shadows

    const baseUrl = process.env.POLLINATIONS_API_URL || config.pollinations.apiUrl;
    const encodedPrompt = encodeURIComponent(prompt);
    
    // Construct query parameters for the Pollinations rendering engine
    const queryParams = new URLSearchParams({
      width: width.toString(),
      height: height.toString(),
      seed: seed.toString(),
      model: model,
      nologo: 'true',
      enhance: 'true'
    });

    const apiUrl = `${baseUrl}/p/${encodedPrompt}?${queryParams.toString()}`;
    
    logger.info(`Requesting Pollinations AI image generation...`);
    logger.info(`Prompt: "${prompt}"`);
    logger.info(`API Query: ${apiUrl}`);

    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      attempt++;
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 15000); // 15 seconds request timeout

      try {
        const response = await fetch(apiUrl, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`Pollinations HTTP Error: ${response.status} ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (buffer.length < 5000) {
          throw new Error('Received highly corrupted or empty image buffer from AI engine.');
        }

        logger.info(`Successfully generated AI image from Pollinations (Buffer size: ${buffer.length} bytes)`);
        
        return {
          buffer,
          seed,
          prompt,
          model
        };
      } catch (error) {
        clearTimeout(timeoutId);
        let errorMsg = error.message;
        if (error.name === 'AbortError') {
          errorMsg = 'Request timed out after 15 seconds';
        }
        logger.error(`AI Generation attempt ${attempt} failed: ${errorMsg}`);
        
        if (attempt >= maxRetries) {
          throw new Error(`Failed to generate image via Pollinations after ${maxRetries} attempts. Details: ${errorMsg}`);
        }
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, attempt * 1500));
      }
    }
  }
};

export default pollinationsClient;
