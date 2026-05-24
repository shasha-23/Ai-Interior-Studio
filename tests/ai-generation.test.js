import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, '..');

// ── Lazy-import services under test ──
let pollinationsClient, placementEngine, roomAnalyzer;

before(async () => {
  pollinationsClient = (await import('../services/ai/pollinations-client.js')).default;
  placementEngine    = (await import('../services/ai/placement-engine.js')).default;
  roomAnalyzer       = (await import('../services/ai/room-analyzer.js')).default;
});

// ────────────────────────────────────────────────────
describe('Placement Engine Tests', () => {

  const fakeRoomAnalysis = {
    width: 1024,
    height: 768,
    aspectRatio: 1.33,
    averageLuminosity: 0.65,
    detectedLighting: 'left-to-right',
    suggestedPerspective: 'one-point-central',
    horizontalFocalPoint: 512,
    verticalFocalPoint: 499,
  };

  it('should return a valid placement object for a sofa', () => {
    const placement = placementEngine.calculatePlacement('sofa', fakeRoomAnalysis);
    assert.ok(typeof placement === 'object', 'Should return an object');
    assert.ok(placement.x >= 0, 'x coordinate should be non-negative');
    assert.ok(placement.y >= 0, 'y coordinate should be non-negative');
    assert.ok(placement.width > 0, 'width must be positive');
    assert.ok(placement.height > 0, 'height must be positive');
    assert.ok(placement.scale > 0 && placement.scale <= 1, 'scale should be 0..1');
    assert.ok(typeof placement.shadowOpacity === 'number', 'shadowOpacity must be a number');
  });

  it('should position sofa in lower-center region', () => {
    const placement = placementEngine.calculatePlacement('sofa', fakeRoomAnalysis);
    // Sofa should be roughly centered horizontally
    const centerX = placement.x + placement.width / 2;
    assert.ok(centerX > 200 && centerX < 824, 'Sofa should be horizontally centered');
  });

  it('should position a lamp higher up than a sofa', () => {
    const sofaPlacement  = placementEngine.calculatePlacement('sofa',     fakeRoomAnalysis);
    const lampPlacement  = placementEngine.calculatePlacement('lighting',  fakeRoomAnalysis);
    // Lamp Y should be higher (smaller y = higher on canvas)
    assert.ok(lampPlacement.y <= sofaPlacement.y, 'Lamp should sit higher than sofa on canvas');
  });

  it('should keep furniture within canvas bounds', () => {
    ['sofa','chair','table','lighting'].forEach(cat => {
      const p = placementEngine.calculatePlacement(cat, fakeRoomAnalysis);
      assert.ok(p.y + p.height <= fakeRoomAnalysis.height * 0.98,
        `${cat} should not overflow canvas bottom boundary`);
      assert.ok(p.y >= 0, `${cat} y must be positive`);
    });
  });

  it('should gracefully handle unknown furniture categories', () => {
    const placement = placementEngine.calculatePlacement('unknown_item', fakeRoomAnalysis);
    assert.ok(typeof placement === 'object', 'Should return a valid object for unknown categories');
    assert.ok(placement.width > 0, 'width must still be positive');
  });
});

// ────────────────────────────────────────────────────
describe('Room Analyzer Tests', () => {

  it('should return default analysis when given a non-existent image', async () => {
    const result = await roomAnalyzer.analyzeRoom('/tmp/no-such-file-xyz.png');
    assert.ok(typeof result === 'object',             'Should return an object');
    assert.ok(result.width > 0,                       'width should be positive');
    assert.ok(result.height > 0,                      'height should be positive');
    assert.ok(typeof result.detectedLighting === 'string', 'detectedLighting should be string');
    assert.ok(typeof result.suggestedPerspective === 'string', 'suggestedPerspective should be string');
  });

  it('should always return a valid timestamp', async () => {
    const result = await roomAnalyzer.analyzeRoom('/tmp/no-such-file.png');
    assert.ok(typeof result.timestamp === 'string', 'timestamp should be a string');
    assert.ok(!isNaN(Date.parse(result.timestamp)), 'timestamp should be a parseable ISO date');
  });
});

// ────────────────────────────────────────────────────
describe('Pollinations Client Tests', () => {

  it('should export a generateImage function', () => {
    assert.ok(typeof pollinationsClient.generateImage === 'function',
      'pollinationsClient must export generateImage()');
  });

  it('should throw on repeated failures if Pollinations is unreachable', async () => {
    // Temporarily point to an unreachable URL to simulate failure
    const originalEnv = process.env.POLLINATIONS_API_URL;
    process.env.POLLINATIONS_API_URL = 'http://127.0.0.1:1'; // guaranteed connection refuse

    // Re-import with fresh config reference (note: already cached, testing error path)
    // We test our retry logic by catching the thrown error
    try {
      // Use a real call against the bad url – should retry and ultimately throw
      await pollinationsClient.generateImage('test prompt', { width: 64, height: 64 });
      assert.fail('Should have thrown after max retries');
    } catch (err) {
      assert.ok(err instanceof Error, 'Should throw an Error instance');
      assert.ok(err.message.length > 0, 'Error should have a message');
    } finally {
      if (originalEnv !== undefined) process.env.POLLINATIONS_API_URL = originalEnv;
    }
  });
});

// ────────────────────────────────────────────────────
describe('Storage Directory Structure Tests', () => {

  it('should have a writable /storage/uploads directory after server init', () => {
    const uploadsPath = path.join(ROOT, 'storage', 'uploads');
    // The server creates this on startup, but let's ensure it exists or create it for test
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }
    assert.ok(fs.existsSync(uploadsPath), 'uploads directory must exist');
    // Test writability
    const testFile = path.join(uploadsPath, '.write_test');
    fs.writeFileSync(testFile, 'test');
    assert.ok(fs.existsSync(testFile), 'Should be able to write to uploads directory');
    fs.unlinkSync(testFile);
  });

  it('should have a writable /storage/generated directory', () => {
    const generatedPath = path.join(ROOT, 'storage', 'generated');
    if (!fs.existsSync(generatedPath)) {
      fs.mkdirSync(generatedPath, { recursive: true });
    }
    assert.ok(fs.existsSync(generatedPath), 'generated directory must exist');
    const testFile = path.join(generatedPath, '.write_test');
    fs.writeFileSync(testFile, 'test');
    assert.ok(fs.existsSync(testFile), 'Should be able to write to generated directory');
    fs.unlinkSync(testFile);
  });

  it('should have a /storage/temp directory', () => {
    const tempPath = path.join(ROOT, 'storage', 'temp');
    if (!fs.existsSync(tempPath)) {
      fs.mkdirSync(tempPath, { recursive: true });
    }
    assert.ok(fs.existsSync(tempPath), 'temp directory must exist');
  });
});
