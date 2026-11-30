import { describe, it, expect } from 'vitest';
import {
  MAX_IMAGE_BYTES,
  ALLOWED_IMAGE_TYPES,
  isAllowedImageType,
  checkRateLimit,
  RATE_LIMIT_MAX,
  getClientIp,
  isModelRestrictedError,
} from '@/lib/scan-guard';

describe('isAllowedImageType', () => {
  it('akzeptiert die drei erlaubten Bildtypen', () => {
    for (const type of ALLOWED_IMAGE_TYPES) {
      expect(isAllowedImageType(type)).toBe(true);
    }
  });

  it('lehnt andere Content-Types ab', () => {
    expect(isAllowedImageType('image/gif')).toBe(false);
    expect(isAllowedImageType('application/pdf')).toBe(false);
    expect(isAllowedImageType('')).toBe(false);
  });

  it('lehnt HEIC ab, weil das Modell es nicht verarbeiten kann', () => {
    expect(isAllowedImageType('image/heic')).toBe(false);
  });
});

describe('MAX_IMAGE_BYTES', () => {
  it('liegt bei 4 MB', () => {
    expect(MAX_IMAGE_BYTES).toBe(4 * 1024 * 1024);
  });
});

describe('checkRateLimit', () => {
  it('erlaubt bis zum Limit und blockt danach', () => {
    const ip = '203.0.113.10';
    const now = Date.now();
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      expect(checkRateLimit(ip, now).allowed).toBe(true);
    }
    const blocked = checkRateLimit(ip, now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('zaehlt Anfragen pro IP unabhaengig voneinander', () => {
    const now = Date.now();
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit('203.0.113.20', now);
    expect(checkRateLimit('203.0.113.20', now).allowed).toBe(false);
    expect(checkRateLimit('203.0.113.21', now).allowed).toBe(true);
  });

  it('setzt das Limit nach Ablauf des Zeitfensters zurueck', () => {
    const ip = '203.0.113.30';
    const t0 = Date.now();
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit(ip, t0);
    expect(checkRateLimit(ip, t0).allowed).toBe(false);

    const later = t0 + 60 * 60 * 1000 + 1000; // > 1h Fenster
    expect(checkRateLimit(ip, later).allowed).toBe(true);
  });

  it('remaining zaehlt korrekt herunter', () => {
    const ip = '203.0.113.40';
    const now = Date.now();
    expect(checkRateLimit(ip, now).remaining).toBe(RATE_LIMIT_MAX - 1);
    expect(checkRateLimit(ip, now).remaining).toBe(RATE_LIMIT_MAX - 2);
  });
});

describe('getClientIp', () => {
  it('liest die erste Adresse aus x-forwarded-for', () => {
    const req = new Request('http://localhost/api/scan', {
      headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
    });
    expect(getClientIp(req)).toBe('1.2.3.4');
  });

  it('faellt auf x-real-ip zurueck, wenn x-forwarded-for fehlt', () => {
    const req = new Request('http://localhost/api/scan', {
      headers: { 'x-real-ip': '9.9.9.9' },
    });
    expect(getClientIp(req)).toBe('9.9.9.9');
  });

  it('faellt auf "unknown" zurueck ohne jeden Header', () => {
    const req = new Request('http://localhost/api/scan');
    expect(getClientIp(req)).toBe('unknown');
  });
});

describe('isModelRestrictedError', () => {
  it('erkennt Gateway-403 (gesperrtes Modell)', () => {
    expect(isModelRestrictedError({ statusCode: 403 })).toBe(true);
  });
  it('laesst andere Fehler durch', () => {
    expect(isModelRestrictedError({ statusCode: 500 })).toBe(false);
    expect(isModelRestrictedError(new Error('x'))).toBe(false);
    expect(isModelRestrictedError(null)).toBe(false);
    expect(isModelRestrictedError('kaputt')).toBe(false);
  });
});
