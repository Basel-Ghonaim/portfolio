// The page's fixed pictures and clips. They are clients' files, so they are never in this public
// repository: they live in the owner's Cloudinary account, from which they can be withdrawn.

/** The address of a file, by the name the page knows it by. */
export const media = (name: string) => `/media/site/${name}`;
