# wppachicago.org

The WPPA website as plain files: no WordPress, no database, no hosting bill. Pages are Markdown, lists are JSON, and [Eleventy](https://www.11ty.dev/) turns them into HTML. GitHub builds and publishes the site on every change, and once a day to copy standings from TeamSnap.

## Change something

You can edit any of these on github.com (open the file, click the pencil, commit). The site updates a minute or two later.

| To change | Edit |
| --- | --- |
| A page's text | `content/pages/<page>.md` |
| Registration links, status and dates on the home page | `content/_data/registration.json` |
| Key dates and board meetings | `content/_data/keydates.json` |
| Board members | `content/_data/board.json` |
| Sponsors | `content/_data/sponsors.json`, logo in `static/img/sponsors/` |
| Parks and field maps | `content/_data/parks.json` |
| Menu | `content/_data/nav.json` |
| News | add a file to `content/news/`, copying an existing one |

"Coming up" and the registration status move forward by themselves, because the site is rebuilt daily.

## Work on it locally

    npm install
    npm start        # http://localhost:8080

## First-time setup

1. Run `npm install` and `npm run fetch-files` **before the old site is switched off**. This copies six PDFs (rule books, coach manual, travel documents) into `static/`. Until then, the site links to the old site's copies. Commit the result.
2. Push to a GitHub repository whose default branch is `main`.
3. In the repository, go to Settings > Pages and set Source to **GitHub Actions**. Then open the Actions tab, choose "Update standings and publish site" and run it.
4. Add the TeamSnap token (next section). The site publishes without it, using the saved standings.

## Preview for the board

While `"preview": true` is set in `content/_data/site.json`, every page shows a preview banner and asks search engines not to list it.

1. In Settings > Pages, enter `preview.wppachicago.org` as the custom domain and save. Do this **before** the DNS change, so nobody else can claim the address.
2. Where wppachicago.org's DNS is managed, add a CNAME record: host `preview`, value `<github-username>.github.io` (no repository name). Change nothing else.
3. When GitHub shows the domain check as passed, turn on **Enforce HTTPS**. It can take up to 24 hours to become available.
4. Run the workflow again, so links are built for the new address.

## Go live

1. Set `"preview": false` in `content/_data/site.json`.
2. Change the custom domain to `www.wppachicago.org`, then update the `www` and root records as GitHub instructs. **Leave the MX and TXT records alone: they run WPPA's email.**
3. Remove the `preview` record.

## Standings

`scripts/sync-standings.js` reads standings from TeamSnap's API and saves them in `content/_data/standings/`. If TeamSnap fails, the previous standings stay up, the site still publishes, and GitHub emails whoever last edited the schedule.

**Token.** TeamSnap requires an OAuth token. A TeamSnap user who can see WPPA's divisions registers an application with TeamSnap and authorizes it with the `read` scope only: https://www.teamsnap.com/documentation/apiv3/authorization. Save the token in the repository under Settings > Secrets and variables > Actions as `TEAMSNAP_TOKEN`. Never commit it. TeamSnap doesn't document how long tokens last, so expect to renew it.

**First run.** The script has been tested against a stand-in for TeamSnap, not the real service. TeamSnap doesn't publish its field names, so check them first:

    TEAMSNAP_TOKEN=... npm run sync -- --inspect

If a name differs from those listed in `standingsFor()`, add it there.

**Each season.** TeamSnap creates new division IDs. In `content/_data/divisions.json`, update `divisionId`, `season` and `bracket` (the bracket image address from TeamSnap Tournaments), and set `sync` to `true`. `homeStandings` in `site.json` chooses which group the home page shows.
