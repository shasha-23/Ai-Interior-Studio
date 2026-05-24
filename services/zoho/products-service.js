import fs from 'fs';
import path from 'path';
import { createCanvas } from 'canvas';
import config from '../../server-configs.js';
import authService from './auth-service.js';
import logger from '../../utils/logger.js';

// Define a structured fallback catalog of high-quality mock items
const MOCK_PRODUCTS = [
  {
    id: "prod_bed_001",
    name: "Comfy Queen Size Bed",
    sku: "ZHC-BED-COMFY-01",
    price: 1000.00,
    category: "bed",
    color: "light beige",
    imageUrl: "/assets/products/queen_bed.png",
    dimensions: "65\"W x 85\"L x 48\"H",
    description: "Elegant queen-size bed featuring cane-woven panels on the headboard and footboard with a solid wood frame, complete with cozy bedding."
  },
  {
    id: "prod_cabinet_002",
    name: "Wooden Sideboard Cabinet",
    sku: "ZHC-CAB-SIDE-02",
    price: 350.00,
    category: "storage",
    color: "off white",
    imageUrl: "/assets/products/sideboard_cabinet.png",
    dimensions: "60\"W x 18\"D x 32\"H",
    description: "Modern off-white sideboard cabinet featuring vertically ribbed panels, three spacious doors, and gold metallic legs."
  },
  {
    id: "prod_sofa_003",
    name: "Luxury Sofa",
    sku: "ZHC-SOFA-LUX-03",
    price: 600.00,
    category: "sofa",
    color: "white",
    imageUrl: "/assets/products/luxury_sofa_cream.png",
    dimensions: "78\"W x 34\"D x 32\"H",
    description: "Charming cream-white velvet loveseat with a shell-shaped channel tufted backrest and tapered gold metal legs."
  },
  {
    id: "prod_sofa_004",
    name: "Royal Blue Sofa",
    sku: "ZHC-SOFA-BLUE-04",
    price: 799.00,
    category: "sofa",
    color: "royal blue",
    imageUrl: "/assets/products/royal_blue_sofa.png",
    dimensions: "86\"W x 36\"D x 33\"H",
    description: "Bold royal blue velvet channel-tufted 3-seater sofa with gold tapered legs for a modern glam style."
  }
];

export const productsService = {
  fetchProducts: async () => {
    // If not connected to Zoho or in mock mode, fall back
    if (config.zoho.useMock || !authService.isConnected()) {
      logger.info('Fetching mock Zoho Commerce products (Mock fallback enabled)');
      return MOCK_PRODUCTS;
    }

    try {
      const accessToken = await authService.getAccessToken();
      const tokens = authService.getTokens();
      const orgId = tokens?.organization_id;

      if (!accessToken || !orgId) {
        logger.warn('Zoho credentials not fully loaded. Falling back to local catalog.');
        return MOCK_PRODUCTS;
      }

      // Live fetch from Zoho Commerce API
      const response = await fetch(`${config.zoho.apiUrl}/products?organization_id=${orgId}`, {
        headers: {
          'Authorization': `Zoho-oauthtoken ${accessToken}`
        }
      });

      const data = await response.json();
      
      if (!data.products || data.products.length === 0) {
        logger.info('No products returned from live Zoho. Using interactive fallback items.');
        return MOCK_PRODUCTS;
      }

      // Map Zoho API structure to our dashboard schema
      return data.products.map(p => ({
        id: p.product_id,
        name: p.product_name,
        sku: p.sku || 'ZHC-PROD',
        price: p.rate || 0,
        category: p.category_name?.toLowerCase() || 'furniture',
        color: p.color || 'neutral',
        imageUrl: p.image_url || '/assets/products/sofa.png',
        dimensions: p.dimensions || 'N/A',
        description: p.description || ''
      }));
    } catch (error) {
      logger.error('Failed to fetch live Zoho products, utilizing local items', error);
      return MOCK_PRODUCTS;
    }
  },

  getProductById: async (id) => {
    const products = await productsService.fetchProducts();
    return products.find(p => p.id === id) || null;
  },

  // Generates beautifully rendered furniture silhouettes programmatically if missing
  initializeCatalogAssets: () => {
    const prodAssetsDir = path.join(config.paths.public, 'assets', 'products');
    
    // Helper to draw a queen bed
    const drawQueenBed = (ctx) => {
      ctx.clearRect(0, 0, 400, 300);
      // Headboard (Warm brown/honey tone)
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.roundRect(50, 80, 300, 100, 15);
      ctx.fill();

      // Cane details in headboard (light yellow/rattan)
      ctx.fillStyle = '#E8C587';
      ctx.beginPath();
      ctx.roundRect(70, 100, 260, 60, 5);
      ctx.fill();

      // Mattress (light grey bedding)
      ctx.fillStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.roundRect(60, 150, 280, 70, 10);
      ctx.fill();

      // Pillows (beige/white)
      ctx.fillStyle = '#F3F4F6';
      ctx.beginPath();
      ctx.roundRect(90, 135, 90, 30, 5);
      ctx.roundRect(220, 135, 90, 30, 5);
      ctx.fill();
    };

    // Helper to draw a sideboard cabinet
    const drawSideboardCabinet = (ctx) => {
      ctx.clearRect(0, 0, 400, 300);
      // Legs (gold)
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(80, 210); ctx.lineTo(80, 260);
      ctx.moveTo(320, 210); ctx.lineTo(320, 260);
      ctx.stroke();

      // Main Cabinet Body (Off-white)
      ctx.fillStyle = '#FAFAF9';
      ctx.beginPath();
      ctx.roundRect(60, 90, 280, 130, 8);
      ctx.fill();

      // Door lines (ribbed texture)
      ctx.strokeStyle = '#E7E5E4';
      ctx.lineWidth = 2;
      for (let x = 80; x < 340; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 90);
        ctx.lineTo(x, 220);
        ctx.stroke();
      }
    };

    // Helper to draw cream luxury sofa
    const drawLuxurySofaCream = (ctx) => {
      ctx.clearRect(0, 0, 400, 300);
      // Legs (gold)
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(80, 210); ctx.lineTo(60, 250);
      ctx.moveTo(320, 210); ctx.lineTo(340, 250);
      ctx.stroke();

      // Sofa Backrest (scalloped cream white)
      ctx.fillStyle = '#FAF8F5';
      ctx.beginPath();
      ctx.roundRect(60, 80, 280, 100, 20);
      ctx.fill();

      // Tufting lines/ribs
      ctx.strokeStyle = '#E3DFD5';
      ctx.lineWidth = 3;
      for (let x = 100; x < 320; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 80);
        ctx.lineTo(x, 180);
        ctx.stroke();
      }

      // Seat cushion
      ctx.fillStyle = '#F5F2EB';
      ctx.beginPath();
      ctx.roundRect(50, 160, 300, 60, 10);
      ctx.fill();
    };

    // Helper to draw royal blue sofa
    const drawRoyalBlueSofa = (ctx) => {
      ctx.clearRect(0, 0, 400, 300);
      // Legs (gold)
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(80, 210); ctx.lineTo(60, 250);
      ctx.moveTo(320, 210); ctx.lineTo(340, 250);
      ctx.stroke();

      // Sofa Backrest (Royal blue)
      ctx.fillStyle = '#0B3C9B';
      ctx.beginPath();
      ctx.roundRect(60, 80, 280, 100, 20);
      ctx.fill();

      // Tufting lines/ribs
      ctx.strokeStyle = '#07245C';
      ctx.lineWidth = 3;
      for (let x = 100; x < 320; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 80);
        ctx.lineTo(x, 180);
        ctx.stroke();
      }

      // Seat cushion
      ctx.fillStyle = '#1155DD';
      ctx.beginPath();
      ctx.roundRect(50, 160, 300, 60, 10);
      ctx.fill();
    };

    const assets = [
      { filename: 'queen_bed.png', drawer: drawQueenBed },
      { filename: 'sideboard_cabinet.png', drawer: drawSideboardCabinet },
      { filename: 'luxury_sofa_cream.png', drawer: drawLuxurySofaCream },
      { filename: 'royal_blue_sofa.png', drawer: drawRoyalBlueSofa }
    ];

    assets.forEach(asset => {
      const filePath = path.join(prodAssetsDir, asset.filename);
      if (!fs.existsSync(filePath)) {
        try {
          const canvas = createCanvas(400, 300);
          const ctx = canvas.getContext('2d');
          asset.drawer(ctx);
          const buffer = canvas.toBuffer('image/png');
          fs.writeFileSync(filePath, buffer);
          logger.info(`Generated programmatically transparent product asset: ${filePath}`);
        } catch (err) {
          logger.error(`Failed to create programmatically fallback asset ${asset.filename}`, err);
        }
      }
    });
  }
};

export default productsService;
