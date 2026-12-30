import type { APIRoute } from 'astro';
import { creditsMarkdown } from '../lib/markdown';

export const GET: APIRoute = () =>
  new Response(creditsMarkdown(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
