import { VIDEO_VERSIONS } from '@portfolio/shared/works';

// Cloudinary makes a version of a video by its address alone: the version's rules stand right after
// "/upload/". An address of any other place is left as it is.
const UPLOAD = '/video/upload/';
const LIGHT = `${UPLOAD}${VIDEO_VERSIONS.light}/`;

/** The address of a video's light version. */
export const lightOf = (videoUrl: string) => videoUrl.replace(UPLOAD, LIGHT);

/** The address of the video as it was uploaded, whichever version `videoUrl` names. */
export const wholeOf = (videoUrl: string) => videoUrl.replace(LIGHT, UPLOAD);

/**
 * A light, silent clip cut from a whole video. Cloudinary makes it on the first visit, once. If it
 * cannot, the row keeps showing the cover.
 */
export const clipOf = (videoUrl: string) =>
  wholeOf(videoUrl).replace(UPLOAD, `${UPLOAD}${VIDEO_VERSIONS.clip}/`);
