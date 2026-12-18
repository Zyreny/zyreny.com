import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import {
  computeVisitorHash,
  getContentStats,
  isAllowedOrigin,
  normalizeContentId,
  recordContentLike,
  removeContentLike,
} from '../../../lib/analytics-db';

export const prerender = false;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export const GET: APIRoute = async ({ params, request }) => {
  const id = normalizeContentId(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid content id' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const db = env?.DB;
  if (!db) {
    return new Response(
      JSON.stringify({ likes: 0, liked: false, offline: true }),
      { status: 200, headers: JSON_HEADERS }
    );
  }

  const salt = env.HASH_SALT || 'zyreny-default-salt';
  const visitorHash = await computeVisitorHash(request, salt);
  const stats = await getContentStats(db, id, visitorHash);

  return new Response(JSON.stringify({ likes: stats.likes, liked: stats.liked }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const POST: APIRoute = async ({ params, request }) => {
  if (!isAllowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Forbidden origin' }), {
      status: 403,
      headers: JSON_HEADERS,
    });
  }

  const id = normalizeContentId(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid content id' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const db = env?.DB;
  if (!db) {
    return new Response(
      JSON.stringify({ likes: 0, liked: false, newlyLiked: false, offline: true }),
      { status: 200, headers: JSON_HEADERS }
    );
  }

  const salt = env.HASH_SALT || 'zyreny-default-salt';
  const visitorHash = await computeVisitorHash(request, salt);
  const result = await recordContentLike(db, id, visitorHash);

  return new Response(JSON.stringify(result), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const DELETE: APIRoute = async ({ params, request }) => {
  if (!isAllowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Forbidden origin' }), {
      status: 403,
      headers: JSON_HEADERS,
    });
  }

  const id = normalizeContentId(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid content id' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const db = env?.DB;
  if (!db) {
    return new Response(
      JSON.stringify({ likes: 0, liked: false, removed: false, offline: true }),
      { status: 200, headers: JSON_HEADERS }
    );
  }

  const salt = env.HASH_SALT || 'zyreny-default-salt';
  const visitorHash = await computeVisitorHash(request, salt);
  const result = await removeContentLike(db, id, visitorHash);

  return new Response(JSON.stringify(result), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
