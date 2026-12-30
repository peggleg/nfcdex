import type { APIRoute } from 'astro';
import { dinos, eras, SITE } from '../lib/content';

export const GET: APIRoute = () => {
  const sorted = [...dinos].sort((a, b) => a.number - b.number);
  const slugs = sorted.map((d) => d.slug);

  const doc = {
    openapi: '3.1.0',
    info: {
      title: 'NFCdex API',
      version: '1.0.0',
      description:
        'Read-only, static JSON API for the NFCdex collection of prehistoric animals. No authentication is required. All endpoints are generated at build time and served from Cloudflare.',
    },
    servers: [{ url: SITE.url }],
    paths: {
      '/api/dinos.json': {
        get: {
          operationId: 'listDinos',
          summary: 'List every prehistoric animal in the NFCdex collection',
          tags: ['Dinos'],
          responses: {
            '200': {
              description: 'All entries with core facts, sources and image URLs.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DinoList' },
                },
              },
            },
          },
        },
      },
      '/api/dinos/{slug}.json': {
        get: {
          operationId: 'getDino',
          summary: 'Get one prehistoric animal by slug',
          tags: ['Dinos'],
          parameters: [
            {
              name: 'slug',
              in: 'path',
              required: true,
              description: 'Kebab-case identifier from the collection.',
              schema: { type: 'string', enum: slugs },
            },
          ],
          responses: {
            '200': {
              description: 'Full facts for one entry, plus image URLs and picture credits.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DinoDetail' },
                },
              },
            },
            '404': { description: 'No entry exists for this slug.' },
          },
        },
      },
    },
    components: {
      schemas: {
        WowFact: {
          type: 'object',
          properties: {
            emoji: { type: 'string' },
            title: { type: 'string' },
            text: { type: 'string' },
          },
          required: ['emoji', 'title', 'text'],
        },
        Source: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            url: { type: 'string', format: 'uri' },
          },
          required: ['label', 'url'],
        },
        ExtraModel: {
          type: 'object',
          properties: {
            image: { type: 'string', format: 'uri' },
            label: { type: 'string' },
            alt: { type: 'string' },
          },
          required: ['image', 'label', 'alt'],
        },
        DinoSummary: {
          type: 'object',
          properties: {
            number: { type: 'integer', minimum: 1, maximum: sorted.length },
            slug: { type: 'string' },
            section: { type: 'string' },
            name: { type: 'string' },
            scientificName: { type: 'string' },
            pronunciation: { type: 'string' },
            nameMeaning: { type: 'string' },
            group: { type: 'string' },
            isDinosaur: { type: 'boolean' },
            period: { type: 'string' },
            era: { type: 'string', enum: eras.map((e) => e.id) },
            lived: { type: 'string' },
            diet: { type: 'string', enum: ['Meat-eater', 'Plant-eater', 'Omnivore'] },
            dietNote: { type: ['string', 'null'] },
            length: { type: 'string' },
            weight: { type: 'string' },
            where: { type: 'string' },
            intro: { type: 'string' },
            wowFacts: { type: 'array', items: { $ref: '#/components/schemas/WowFact' } },
            sizeCompare: { type: 'string' },
            url: { type: 'string', format: 'uri' },
            image: { type: 'string', format: 'uri' },
            extraModels: { type: 'array', items: { $ref: '#/components/schemas/ExtraModel' } },
            sources: { type: 'array', items: { $ref: '#/components/schemas/Source' } },
          },
          required: [
            'number',
            'slug',
            'section',
            'name',
            'scientificName',
            'pronunciation',
            'nameMeaning',
            'group',
            'isDinosaur',
            'period',
            'era',
            'lived',
            'diet',
            'length',
            'weight',
            'where',
            'intro',
            'wowFacts',
            'sizeCompare',
            'url',
            'image',
            'extraModels',
            'sources',
          ],
        },
        DinoList: {
          type: 'object',
          properties: {
            section: { type: 'string' },
            title: { type: 'string' },
            count: { type: 'integer' },
            dinos: { type: 'array', items: { $ref: '#/components/schemas/DinoSummary' } },
          },
          required: ['section', 'title', 'count', 'dinos'],
        },
        ModelImage: {
          type: 'object',
          properties: {
            url: { type: 'string', format: 'uri' },
            alt: { type: 'string' },
            credit: { type: 'string' },
          },
          required: ['url', 'alt', 'credit'],
        },
        RealWorldImage: {
          type: 'object',
          properties: {
            url: { type: 'string', format: 'uri' },
            caption: { type: 'string' },
            author: { type: 'string' },
            license: { type: 'string' },
            licenseUrl: { type: 'string' },
            sourceUrl: { type: 'string', format: 'uri' },
          },
          required: ['url', 'caption', 'author', 'license', 'licenseUrl', 'sourceUrl'],
        },
        Images: {
          type: 'object',
          properties: {
            model: { $ref: '#/components/schemas/ModelImage' },
            realWorld: { $ref: '#/components/schemas/RealWorldImage' },
          },
          required: ['model', 'realWorld'],
        },
        DinoDetail: {
          allOf: [
            { $ref: '#/components/schemas/DinoSummary' },
            {
              type: 'object',
              properties: {
                images: { $ref: '#/components/schemas/Images' },
              },
              required: ['images'],
            },
          ],
        },
      },
    },
  };

  return new Response(JSON.stringify(doc, null, 2) + '\n', {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
