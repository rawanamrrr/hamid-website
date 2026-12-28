/** Asks Cloudinary for a width-capped rendition; any other URL is returned untouched. */
export function sized(url: string, width: number): string {
  return url.includes("res.cloudinary.com") && !/[/,]w_\d+/.test(url)
    ? url.replace("/upload/", `/upload/c_limit,w_${width}/`)
    : url;
}
