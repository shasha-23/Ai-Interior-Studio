import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import promptBuilder from '../services/ai/prompt-builder.js';

describe('Prompt Builder Tests', () => {

  it('should build a valid prompt for Scandinavian Living Room with a sofa', () => {
    const prompt = promptBuilder.buildPrompt({
      style: 'Scandinavian',
      roomType: 'Living Room',
      productName: 'Sven Emerald Velvet Sofa',
      productCategory: 'sofa',
      productColor: 'emerald green'
    });

    assert.ok(typeof prompt === 'string', 'Prompt should be a string');
    assert.ok(prompt.length > 50, 'Prompt should be descriptive (>50 chars)');
    assert.ok(prompt.toLowerCase().includes('scandinavian'), 'Prompt must contain style name');
    assert.ok(prompt.toLowerCase().includes('sofa'), 'Prompt must reference the product');
    assert.ok(prompt.toLowerCase().includes('emerald'), 'Prompt must include color');
    assert.ok(prompt.toLowerCase().includes('photorealistic'), 'Prompt must target photorealism');
  });

  it('should build a valid prompt for Industrial Bedroom with a chair', () => {
    const prompt = promptBuilder.buildPrompt({
      style: 'Industrial',
      roomType: 'Bedroom',
      productName: 'Nordic Amber Armchair',
      productCategory: 'chair',
      productColor: 'amber orange'
    });

    assert.ok(prompt.toLowerCase().includes('industrial'), 'Prompt must mention industrial style');
    assert.ok(prompt.toLowerCase().includes('bedroom'), 'Prompt must mention bedroom');
    assert.ok(prompt.toLowerCase().includes('amber'), 'Prompt must include product color');
  });

  it('should build a valid prompt for Modern Office with a lighting fixture', () => {
    const prompt = promptBuilder.buildPrompt({
      style: 'Modern',
      roomType: 'Office Space',
      productName: 'Stellar Brass Arc Floor Lamp',
      productCategory: 'lighting',
      productColor: 'brushed brass'
    });

    assert.ok(prompt.toLowerCase().includes('modern'), 'Prompt must reference modern style');
    assert.ok(prompt.toLowerCase().includes('office'), 'Prompt must reference office space');
    assert.ok(prompt.toLowerCase().includes('brass'), 'Prompt must include brass color');
  });

  it('should fall back gracefully to Scandinavian defaults for unknown style', () => {
    const prompt = promptBuilder.buildPrompt({
      style: 'NonExistentStyle',
      roomType: 'Living Room',
      productName: 'Test Chair',
      productCategory: 'chair',
      productColor: 'white'
    });

    assert.ok(typeof prompt === 'string', 'Should still return a string on unknown style');
    assert.ok(prompt.length > 30, 'Fallback prompt should still be descriptive');
  });

  it('should include custom keywords when supplied', () => {
    const customKeywords = 'ultra wide angle photography shot, Pixar render quality';
    const prompt = promptBuilder.buildPrompt({
      style: 'Bohemian',
      roomType: 'Dining Room',
      productName: 'Oak Table',
      productCategory: 'table',
      productColor: 'light oak',
      customKeywords
    });

    assert.ok(prompt.includes('ultra wide angle'), 'Prompt should contain custom keywords');
    assert.ok(prompt.includes('Pixar'), 'All custom keywords should appear in prompt');
  });

  it('should not produce a prompt with double spaces or trailing whitespace', () => {
    const prompt = promptBuilder.buildPrompt({
      style: 'Traditional',
      roomType: 'Bedroom',
      productName: 'Test Dresser',
      productCategory: 'furniture',
      productColor: 'mahogany'
    });

    assert.ok(!prompt.includes('  '), 'No double spaces allowed in prompt');
    assert.strictEqual(prompt, prompt.trim(), 'Prompt should have no leading/trailing whitespace');
  });
});
