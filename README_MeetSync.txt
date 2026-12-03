# MeetSync — Co-organiser Workspace

## Project files
- `index.html`: page structure and accessible form controls.
- `styles.css`: visual design, layout, and responsive rules.
- `app.js`: sample data, local storage, rendering, and interaction handlers.

## Code organisation
The JavaScript is formatted with consistent indentation and line breaks. Functions are separated by responsibility: data loading/saving, formatting helpers, dashboard rendering, task interactions, submissions, issue reports, notifications, and event listeners.

## Run locally
Keep the three files in the same folder and open `index.html` in a modern browser. No build step or backend is required.

## Publish with GitHub Pages
Upload `index.html`, `styles.css`, and `app.js` to the repository root. In Settings → Pages, select Deploy from a branch, `main`, and `/(root)`. Commit changes after each update; GitHub Pages will redeploy the site.

## Data and limitations
The prototype stores data in the current browser using LocalStorage. Different visitors have separate local data. Submissions and issue reports are simulated locally and are not transmitted to a real creator or server. The front-end permission boundary is a prototype interaction constraint, not server-side security.

## Reset demo data
In the browser developer console, run:
```js
localStorage.removeItem("meetsync_coorganiser_v2");
location.reload();
```
