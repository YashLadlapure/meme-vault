import { describe, expect, it } from 'vitest';
import { MAX_UPLOAD_BYTES, titleFromFilename, validateImage } from './files';

describe('validateImage', () => {
  it('accepts supported images under the limit', () => {
    expect(validateImage({ type: 'image/png', size: 1024 })).toBeNull();
  });

  it('rejects other types and oversized files', () => {
    expect(validateImage({ type: 'application/pdf', size: 10 })).not.toBeNull();
    expect(validateImage({ type: 'image/gif', size: MAX_UPLOAD_BYTES + 1 })).not.toBeNull();
  });
});

describe('titleFromFilename', () => {
  it('drops the extension and tidies separators', () => {
    expect(titleFromFilename('distracted-boyfriend_v2.jpg')).toBe('distracted boyfriend v2');
  });
});
