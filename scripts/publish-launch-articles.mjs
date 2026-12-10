#!/usr/bin/env node
/**
 * Batch-publish SEO articles from scripts/launch-articles.json to Tokineko CMS
 * using the existing /api/automation/articles endpoint (idempotent upsert by slug).
 *
 * Usage:
 *   N8N_API_KEY="tk_auto_xxx" APP_URL="https://shimaolab.com" node scripts/publish-launch-articles.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const baseUrl = (process.env.APP_URL || 'https://shimaolab.com').replace(/\/+$/, '');
const apiKey = (process.env.N8N_API_KEY || '').trim();

if (!apiKey) {
  console.error('Error: N8N_API_KEY is required.');
  console.error('Get or generate your Automation API Key in https://shimaolab.com/admin (n8n / Automation tab), then run:');
  console.error('  N8N_API_KEY="your_key" APP_URL="https://shimaolab.com" node scripts/publish-launch-articles.mjs');
  process.exit(1);
}

const jsonPath = path.join(__dirname, 'launch-articles.json');
const articles = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

console.log(`Publishing ${articles.length} SEO articles to ${baseUrl} ...`);

for (const art of articles) {
  const resp = await fetch(`${baseUrl}/api/automation/articles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
    },
    body: JSON.stringify({ ...art, upsertBySlug: true }),
  });

  const text = await resp.text();
  if (!resp.ok) {
    console.error(`  [FAIL ${resp.status}] ${art.slug}: ${text}`);
    process.exitCode = 1;
    continue;
  }
  const data = JSON.parse(text);
  console.log(`  [${data.action.toUpperCase()}] (${art.lang}) ${data.articleUrl}`);
}

console.log('Done! Sitemap automatically updated at:', `${baseUrl}/sitemap.xml`);
