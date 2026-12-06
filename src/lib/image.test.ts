import { describe, expect, it } from 'vitest';
import { blurHash, downloadUrl, thumb } from './image';

const url = 'https://res.cloudinary.com/demo/image/upload/v1/meme-vault/cat.png';

describe('image helpers', () => {
  it('inserts a resize transformation after /upload/', () => {
    expect(thumb(url, 480)).toBe(
      'https://res.cloudinary.com/demo/image/upload/w_480,c_limit,q_auto,f_auto/v1/meme-vault/cat.png'
    );
  });

  it('builds a download url and a tiny placeholder', () => {
    expect(downloadUrl(url)).toContain('/upload/fl_attachment/');
    expect(blurHash(url)).toContain('w_24');
  });

  it('leaves urls from other hosts alone', () => {
    const other = 'https://example.com/upload/a.png';
    expect(thumb(other, 100)).toBe(other);
  });
});

describe('cssUrl', () => {
  it('encodes characters that could break out of a css string', async () => {
    const { cssUrl } = await import('./image');
    expect(cssUrl(String.raw`https://x.test/a"b\c`)).toBe('https://x.test/a%22b%5Cc');
  });
});
