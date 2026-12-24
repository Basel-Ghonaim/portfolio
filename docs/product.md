# The product

One Arabic page that wins clients for a video editor and motion designer, and one private page that manages its works. Most visitors open the link from WhatsApp, on a phone.

## 1. The public page: `/`

Arabic, right to left, dark, and made for the phone first. It holds, in order:

1. **The layers** («شغّل الطبقات»): one video with buttons under it that add the layers of the work one by one, from the raw footage to the finished ad. Each layer is a complete video file that includes the layers before it; all have the same length and size, so switching keeps the moment.
2. **The works,** divided by sector: restaurant, education, store, company. A video plays in its place.
3. **The services,** from the CV.
4. **The CV** as a download, and a **WhatsApp button** that stays on the screen.

## 2. The dashboard: `/admin`

One page, for the owner's GitHub account only: add a work, edit it, reorder the works, and hide or show one. There is no delete: hiding is enough.

## 3. The table: `works`

| Column | Holds | Rule |
|---|---|---|
| `id` | The work's number | Automatic |
| `title` | The title | Required, up to 80 characters |
| `client` | Who it was made for | Optional, up to 60 |
| `sector` | `restaurant`, `education`, `store`, or `company` | Required |
| `description` | A short description | Optional, up to 200 |
| `video_url`, `cover_url` | The files' addresses | Required |
| `width`, `height` | The video's size in pixels | Read from the uploaded file |
| `position` | The order; the lowest is shown first | A new work is placed first |
| `visible` | Shown to visitors or hidden | Hidden until shown |
| `created_at`, `updated_at` | Dates | Automatic |

The schema is `apps/api/prisma/schema.prisma`; the types and limits both apps use are in `packages/shared/src/works`.

## 4. The API: `/api/v1`

JSON only. A success is `{ success: true, data }`. An error is `{ success: false, error: { type, message, errors?, requestId } }`, whose types and field codes are in `packages/shared/src/core/envelope.ts`. `message` is for developers and is never shown: the web words each `type` and field code in Arabic.

**Public**

| Request | Answers |
|---|---|
| `GET /works` | 200, the visible works in order, as `PublicWork[]` |

The server also puts the same list in the public page's HTML, so the page draws without a second request. The CDN keeps that page for a minute, so a change in the dashboard shows within about a minute.

**The session,** under `/admin`

| Request | Answers |
|---|---|
| `GET /admin/session` | 200, an `AdminSession`. Open to anyone; it says only whether *this* browser is signed in and what is set up |
| `GET /admin/sign-in` | 302 to GitHub |
| `GET /admin/callback` | 302 to `/admin` with the session cookie, or to `/admin?error=refused`, `failed`, or `setup` without one |
| `POST /admin/sign-out` | 204, and the cookie is cleared |

**The works,** under `/admin`. Each needs the owner's session (401 without it), and each write needs the site's own origin (403 without it).

| Request | Body | Answers |
|---|---|---|
| `GET /admin/works` | | 200, every work in order, as `Work[]` |
| `POST /admin/works` | `WorkFields` | 201, the new `Work`, placed first |
| `PATCH /admin/works/:id` | any of `WorkFields` | 200, the `Work`; 404 when there is none |
| `PUT /admin/works/order` | `WorksOrder`: every id once, the first shown first | 200, `Work[]` in the new order; 409 when the ids are not exactly the works' |
| `POST /admin/uploads` | `{ kind: 'video' \| 'cover' }` | 201, an `UploadTicket`; 503 when Cloudinary is not set up |

A field that fails its rule answers 422 with `errors: { field: [code] }`. The browser sends a file straight to Cloudinary with its ticket, then saves the address and size that Cloudinary answers.
