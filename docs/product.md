# The product

One page, in Arabic and in English, that wins clients for a video editor and motion designer, and one private page that manages its works. Most visitors open the link from WhatsApp, on a phone.

## 1. The public page: `/` in Arabic, `/en` in English

The same page in both languages, and made for the phone first. Its idea: the five dots of the owner's name are keyframes, one for each trade, and each leads to its chapter. Neutral greys and one colour, so every client's colour reads true. It holds, in order:

1. **The opening:** the name, whose dots are links to the chapters, and the two switches: the other language, and the mode.
2. **Writing and directing:** how the work goes, in five steps on a motion path whose key rides along with the page. Over them, a film whose approved storyboard is its timeline: fixed content, shown once the film's client agrees.
3. **Editing:** «شغّل الطبقات», one shot of an ad with a layer more at each step, then the works of kind `editing`.
4. **Motion graphics:** the works of kind `motion`.
5. **AI:** the works of kind `people`, then `characters`.
6. **Visual identity:** the social media designs by project, then the reels' covers. Fixed content.
7. **The template:** the visitor writes a name, and its dots move as the owner's do.
8. **The closing:** the owner's photo and name, WhatsApp, what they have done and for whom, the CV, and the email.

A row has its own slider: a keyframe for each work, two arrows, and a count. A tap opens a work alone, whole and with sound, with the next one and a WhatsApp message that names it. A phone's back button closes it, and the arrow keys move between the works. A project's posts open together, and a tap on one shows it alone. On the screen at all times: the WhatsApp button, with the owner's face at its tip, and the map of the sections. Both step aside when something the visitor uses is under them. The button's message is already written and names the section it is sent from, so the owner knows what brought a client, and no visitor is counted.

The opening is in the page's own HTML too: the build puts it there (`apps/web/src/pages/site/openingShell.ts`), so the name shows before the script has run, and the dots fly in once it has. A row's covers load when the row comes near the screen, not with the page. Only its first works load earlier, once the opening is done, so a tap on a dot of the name finds them there.

A link to the page shows a picture where it is shared: `apps/web/public/share.png`, the opening at 1200 by 630. The page names one address as its own, `https://basel-ghonaim.vercel.app/`.

**The two languages.** Arabic is read from the right and English from the left, rows, arrows, and curve included. The name stays the Arabic drawing on both, since the idea is in its dots, and the English page writes it out under it. A visitor is never sent to a language by their browser's own: the link opens what was sent. Each page names its own address, its own share picture, and the other page. The English page offers no CV until there is an English one.

**The two modes,** light and dark. The page follows the device until the visitor chooses the other one, which their browser then remembers. The dark mode turns the greys over: the chapters still differ by their ground, the black ones stay black, and the closing stays the key's own colour. Every pair of text and ground passes AA in both.

The fixed content is in `apps/web/src/pages/site/content`, each line in both languages side by side: neither is changed alone. A work that may not be published yet is not named there, nor in a migration: this repository is as public as the page.

## 2. The dashboard: `/admin`

One page, in Arabic, for the owner's GitHub account only: add a work, edit it, reorder the works, and hide or show one, or set the date it shows on by itself. The hidden works that wait for a date, or that hold a note, are listed first. There is no delete: hiding is enough.

## 3. The table: `works`

| Column | Holds | Rule |
|---|---|---|
| `id` | The work's number | Automatic |
| `title` | The title | Required, up to 80 characters |
| `client` | Who it was made for | Optional, up to 60 |
| `kind` | `editing`, `motion`, `people`, or `characters`: the row it is in | Required |
| `description` | The line under the title: the field, and for whom | Optional, up to 200. Without it the client is shown |
| `title_en`, `description_en` | The same two on the English page | Optional, with the same limits. Without one the Arabic is shown |
| `video_url`, `cover_url` | The files' addresses | Required. A video above 10 MB is named by its light version, and the page plays the original until that one is made |
| `clip_url` | A light, silent clip that plays in the row | Optional: without it the page cuts four seconds from the video, by its Cloudinary address. A new video clears it |
| `width`, `height` | The video's size in pixels | Read from the uploaded file |
| `position` | The order; the lowest is shown first | A new work is placed first |
| `visible` | Shown to visitors or hidden | Hidden until shown |
| `show_at` | When a hidden work shows by itself | Optional. Showing a work, or hiding it without a date, clears it. The API answers a work whose date has come as a visible one |
| `note` | The owner's own note | Optional, up to 200. Never public |
| `created_at`, `updated_at` | Dates | Automatic |
| `sector` | What `kind` replaced | Unused; a later migration drops it |

The schema is `apps/api/prisma/schema.prisma`; the types and limits both apps use are in `packages/shared/src/works`.

## 4. The API: `/api/v1`

JSON only. A success is `{ success: true, data }`. An error is `{ success: false, error: { type, message, errors?, requestId } }`, whose types and field codes are in `packages/shared/src/core/envelope.ts`. `message` is for developers and is never shown: the web words each `type` and field code in Arabic.

**Public**

| Request | Answers |
|---|---|
| `GET /works` | 200, the visible works in order, as `PublicWork[]` |

The server also puts the same list in the public page's HTML, so the page draws without a second request. The CDN keeps its copy of that page, and every change in the dashboard deletes it, so the next visitor gets the page as it is now. No copy is kept past the next `show_at`, so a work shows on its date with no timer.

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
| `POST /admin/uploads` | `{ kind: 'video' \| 'cover', light?: boolean }` | 201, an `UploadTicket`; 503 when Cloudinary is not set up |

A field that fails its rule answers 422 with `errors: { field: [code] }`. The browser sends a file straight to Cloudinary with its ticket, then saves the address and size that Cloudinary answers.
