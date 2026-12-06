// Cloudinary applies transformations that are spliced in after "/upload/".
const MARKER = '/upload/';

function transform(url: string, t: string): string {
  if (!url.includes('res.cloudinary.com') || !url.includes(MARKER)) return url;
  return url.replace(MARKER, `${MARKER}${t}/`);
}

export const thumb = (url: string, width: number) =>
  transform(url, `w_${width},c_limit,q_auto,f_auto`);

export const blurHash = (url: string) => transform(url, 'w_24,q_30,e_blur:300,f_auto');

// For use inside CSS url("..."): keeps a stray quote, backslash or newline from ending the string early.
export const cssUrl = (url: string) => url.replace(/["\\\r\n]/g, encodeURIComponent);

export const downloadUrl = (url: string) => transform(url, 'fl_attachment');
