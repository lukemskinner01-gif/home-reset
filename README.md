# Home Reset

A calm household dashboard for iPhone. Plain HTML, CSS and JavaScript: no accounts, no build step, nothing to install.

## 1. Put it online (free)

Pick one host and stick with it. Saved chores are tied to the web address, so a new address starts empty.

Unzip the project first. On an iPhone, tap the ZIP in the Files app. A computer is easier for this part if you have one handy.

### GitHub Pages

1. Sign in at github.com and create a **public** repository named `home-reset`. (Free accounts can only use Pages with public repositories.)
2. Choose **uploading an existing file** (or **Add file**, then **Upload files**).
3. Select every file *inside* the `home-reset` folder, not the folder itself. Then tap **Commit changes**.
4. Open **Settings**, then **Pages**. Under **Source** pick **Deploy from a branch**, choose `main` and `/ (root)`, and save.
5. Wait a few minutes (up to 10). Your address is `https://YOUR-USERNAME.github.io/home-reset/`.

"Public" means anyone can see the app's files, including the chore and starter project names in `config.js`. What you check off and the projects you add stay on your phone.

### Netlify

1. On a computer, go to app.netlify.com/drop and drag the whole `home-reset` folder onto the page.
2. Create the free account when asked, so the site stays up.
3. To update later, open that same site in Netlify and drop the folder on its **Deploys** page. Don't make a new site.

## 2. Add it to your iPhone

1. Open your address in **Safari** while online.
2. Tap **Share**. On newer iOS versions it may be behind the **•••** button beside the address bar.
3. Scroll down and tap **Add to Home Screen**.
4. Name it **Home Reset**. If you see **Open as Web App**, leave it on.
5. Tap **Add**, then open it once from the Home Screen while still online. After that it works offline.

Start using it from the Home Screen icon, not the Safari tab. iPhone keeps their saved data separately.

## 3. Change chores and schedules

Everything is in `config.js`:

| To change | Edit |
|---|---|
| Daily tasks | `daily` |
| What Low-Energy Mode keeps | `essential: true` or `false` on a daily task |
| Weekly chores | `week`, under the day's name |
| Steps in a chore | `steps` inside that day |
| A day with no chore | Give it only a `title` and `message` |
| Wording, times, greeting | `messages`, `hours`, `rhythm` |
| Day the week starts | `weekStartsOn` |
| Low-Energy Mode switching itself off each night | `turnOffOvernight: true` |
| Limit on active projects | `maxActiveProjects` |

Example: move floors to Wednesday by swapping the two entries.

```js
wednesday: { id: "floors", title: "Floors and general cleaning", detail: "Vacuum or sweep." },
thursday: { title: "Light day", message: "No major chore today." },
```

Keep an existing chore's `id` the same, and give each new chore its own. Colours are at the top of `styles.css`.

On GitHub, open `config.js`, tap the pencil, edit, and commit. Once the site has updated, open the app, fully close it, and open it again. The first opening downloads the change and the second shows it. Your saved data is not affected.

## 4. How it behaves

- Daily tasks clear at midnight, phone time. Weekly chores clear Monday at midnight.
- Unfinished chores are simply cleared. Nothing rolls over or is marked late.
- Laundry reaches Progress only when all four steps are checked.
- Unchecking something also takes it out of Progress.
- Finished projects stay in Progress even after you remove them from Honey-Do.

## 5. Known limitations

- Data lives on one phone. There is no sync, and no backup or export yet.
- Deleting the Home Screen app, or clearing its website data, can erase your history and projects.
- No reminders or notifications. You have to open the app.
- `starterProjects` is only used the first time the app opens. After that, manage projects in the app.
- Tested in Chromium at iPhone sizes, not on a physical iPhone.
- Progress keeps the latest 3,000 entries.

## Files

| File | Job |
|---|---|
| `config.js` | Chores, schedule and wording |
| `store.js` | Saving, resets, history, projects |
| `app.js` | The four screens |
| `styles.css` | The look |
| `pwa.js`, `sw.js` | Offline use and updates |
| `index.html`, `manifest.webmanifest`, `icon-*.png` | Page, install details, icons |
