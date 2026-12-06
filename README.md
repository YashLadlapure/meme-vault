# MemeVault

A personal meme library. Sort images into folders, find anything with a keystroke, share a link in two clicks.

**Live:** https://meme-vault-x46t.vercel.app

I started this because good memes kept getting buried in chat history. The first version was a basic upload form. This version is a rewrite of the frontend and a tightening of the API: typed client, a proper design system, a command palette, and server-side validation and ownership checks.

## Features

- Folders with colours, cover images and counts
- Drag and drop upload, several files at once, per-file titles and size/type checks before anything is sent
- Masonry gallery with progressive image loading and a lightbox (arrow keys, copy link, share, download, delete)
- Command palette on `Ctrl/Cmd + K` for folders, memes and actions. `N` creates a folder, `U` opens upload
- Light and dark themes, following the system setting until you pick one
- Keyboard and screen reader friendly: focus is trapped and restored in dialogs, form errors are announced, motion respects `prefers-reduced-motion`

## Stack

| Layer | Choice | Why |
|---|---|---|
| UI | React 18, TypeScript, Vite | Small bundle, fast dev loop, strict types catch API shape drift |
| Routing | React Router 6 | Route-level code splitting with `lazy` |
| Styling | Plain CSS with design tokens | No runtime, no utility-class noise, theming is a single attribute |
| API | Express | Thin and easy to read |
| Validation | Zod | One schema per route, field-level errors returned to the form |
| Data | MongoDB with Mongoose | Folders and memes map cleanly to documents |
| Images | Cloudinary | Resizing and format negotiation happen on the CDN |
| Hosting | Vercel (static client + serverless API) | Same origin, so no CORS in production |

## Architecture

```
api/index.js            Vercel entry, re-exports the Express app
server/
  app.js                middleware order, route mounting
  config.js             env parsing, refuses to boot without JWT_SECRET
  db.js                 cached Mongo connection for serverless reuse
  cloudinary.js         upload/destroy helpers
  models/               User, Folder, Meme (with indexes)
  middleware/           auth, error handling
  routes/               auth, folders, memes
src/
  lib/                  API client, image URL helpers, file validation
  context/              Auth, Toast, Vault (folders + dialogs)
  hooks/                debounce, hotkeys, theme
  components/           Modal, Lightbox, CommandPalette, dialogs, skeletons
  pages/                Dashboard, FolderPage, AuthPage
  styles/               tokens, base, components
```

A few decisions worth explaining:

- **One API client.** Every request goes through `src/lib/api.ts`. It turns failures into a typed `ApiError` (with per-field messages from the server) and drops the session on a 401. The session itself is an httpOnly cookie, so no script can read it.
- **Vault context owns dialogs.** The palette, upload and new-folder dialogs are opened from the nav, the dashboard, keyboard shortcuts and the palette itself, so their state lives in one provider instead of being threaded through props.
- **Ownership is checked before side effects.** The upload route confirms the folder belongs to the caller before the file is sent to Cloudinary, and removes the asset again if saving the record fails. Deleting a folder deletes its Cloudinary assets too.
- **Errors have one shape.** The server always answers `{ message, fieldErrors? }` and never leaks internals in production.

## Performance

- Route chunks are lazy loaded; the shared vendor chunk is about 53 kB gzipped and the app code is about 9 kB.
- Thumbnails are requested at the size they are shown (`w_560,q_auto,f_auto`), and the full-size image is only fetched in the lightbox.
- Each image shows a 24px blurred preview first and fades in. Width and height are stored at upload, so the gallery reserves space and doesn't shift as images load.
- Below-the-fold images use native lazy loading, and the first few are eager so the largest paint isn't delayed.
- Palette search is debounced and cancels the previous request when you keep typing.
- Folder galleries are paginated server side (24 per page) and the folder list is a single aggregate query, not one count per folder.
- No web fonts are downloaded; the system font stack is used.

## Running locally

You need Node 18+, a MongoDB instance and a Cloudinary account.

```bash
git clone https://github.com/YashLadlapure/meme-vault.git
cd meme-vault
npm install
cp .env.example .env     # fill in the values
npm run dev:server       # API on :5000
npm run dev              # client on :5173, proxies /api to :5000
```

Other scripts:

```bash
npm run typecheck
npm test
npm run build
```

## Environment

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Signing key, 16+ characters (`openssl rand -base64 48`). The server will not start without it |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage |

## API

Sessions use an httpOnly cookie set by `/api/auth/login` and `/api/auth/register`. Anything other than GET must also send `X-Requested-With: fetch`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | username, email, password (8+) |
| POST | `/api/auth/login` | |
| GET | `/api/auth/me` | current user, 401 if signed out |
| POST | `/api/auth/logout` | clears the cookie |
| GET | `/api/folders` | includes `memeCount` and `cover` |
| POST | `/api/folders` | name, description, colour |
| DELETE | `/api/folders/:id` | removes memes and their images |
| GET | `/api/folders/:id/memes?page=` | paginated |
| GET | `/api/memes?q=` | title search across your folders |
| POST | `/api/memes` | multipart: `image`, `folderId`, `title`. 4 MB max |
| DELETE | `/api/memes/:id` | |

## Deploying

The repo is set up for Vercel: `vercel.json` sends `/api/*` to the serverless function and everything else to the SPA. Add the environment variables above in the project settings.

## Security

The short version is in [SECURITY.md](SECURITY.md). Highlights: cookie sessions with a CSRF guard, Zod validation on every route, per-user scoping on every query, signature-checked uploads, rate limits, a strict CSP, and `npm audit` in CI.

## Known limitations

- The rate limiter keeps its counters in memory, so on serverless it is per instance. A shared store such as Redis would make it exact.
- Sessions last seven days and can't be revoked individually. Rotating `JWT_SECRET` signs everyone out.
- Search matches titles only.

## License

MIT
