import { environment } from 'src/env/environment';

type ImageInput = string | null | undefined;

function tryParseJson(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function extractUrlFromObject(value: any): string | null {
  if (!value || typeof value !== 'object') return null;
  const candidates = [
    value.url,
    value.uri,
    value.path,
    value.imageUrl,
    value.imagePath,
    value.coverImage
  ];
  const found = candidates.find((c) => typeof c === 'string' && c.trim().length > 0);
  return found ? String(found).trim() : null;
}

function extractUrlFromString(value: string): string | null {
  const match = value.match(/"url"\s*:\s*"([^"]+)"/i);
  if (match && match[1]) return match[1].trim();
  return null;
}

export function resolveImageUrl(input: ImageInput, fallback?: string | null): string {
  const fallbackValue = fallback ?? '';
  if (!input) return fallbackValue;

  let raw = String(input).trim();
  if (!raw) return fallbackValue;

  if (raw.startsWith('"') && raw.endsWith('"')) {
    raw = raw.slice(1, -1).trim();
  }

  if (raw.startsWith('{') || raw.startsWith('[')) {
    const parsed = tryParseJson(raw);
    if (Array.isArray(parsed)) {
      const first = parsed.find((item) => typeof item === 'string' && item.trim().length > 0);
      if (first) raw = String(first).trim();
    } else if (parsed) {
      const extracted = extractUrlFromObject(parsed);
      if (extracted) raw = extracted;
    }
  }

  if (!raw) {
    return fallbackValue;
  }

  const extracted = extractUrlFromString(raw);
  if (extracted) {
    raw = extracted;
  }

  if (!raw) return fallbackValue;

  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:')) {
    return raw;
  }

  if (raw.startsWith('assets/') || raw.startsWith('/assets/')) {
    return raw;
  }

  const base = (environment.apiRoot || environment.apiHost.replace(/\/api\/?$/, '/')).replace(/\/$/, '');
  const cleaned = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${cleaned}`;
}
