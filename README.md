# ShareGrid

Give More. Waste Less. Connect Communities.

ShareGrid supports accounts, profiles, institution review, bookmarks and real donation listings. The three sample Bengaluru requests on the home page are a separate demonstration. No reservations, matching or delivery dispatch are enabled.

## Review Phase 3

- [Browse donations](http://127.0.0.1:3000/donations) without signing in. Search by title, description, area or category. Filter by category or current pickup availability. Six listings appear per page.
- Register an individual or business donor and use Mailpit to verify your email. Sign in and open [My donations](http://127.0.0.1:3000/donations/mine), [New donation](http://127.0.0.1:3000/donations/new) or [Share surplus food](http://127.0.0.1:3000/donations/food).
- Use whole quantities. Enable partial pickup before recording smaller handovers. Time inputs use the browser timezone. Nonperishable listings expire at pickup close. Food and grocery pickup must close by the donor-provided deadline. Prepared food requires a preparation time. A food deadline can be shortened after publication. Donors attest to suitability. ShareGrid cannot independently inspect food.
- Include up to five photos. Leave addresses and contact details out of public text and images. Enter them in the private pickup fields. Only the owner can open the directions link, which shares the destination with Google when clicked.
- Edit an active listing, record a pickup after it opens, or cancel the remaining quantity. A full pickup completes the donation. Closed entries stay in your history. Statistics count distinct listings with a recorded handover, including partial ones.
- The donation list may be empty on first launch. Browser tests use labeled local QA accounts, close test donations and leave their owner history intact.

## Local setup

Use Node 22.16+, Java 21–24 and Docker Compose with Linux containers. Start Docker Desktop. In PowerShell from the project root, create local development secrets once. Keep the generated .env private.

```powershell
if (!(Test-Path .env)) {
  node -e "const key=()=>require('crypto').randomBytes(48).toString('hex');require('fs').writeFileSync('.env','DB_PASSWORD='+key()+'\nJWT_SECRET='+key()+'\n',{flag:'wx'})"
}
docker compose up -d --wait
Set-Location backend
.\mvnw.cmd package
java -jar target/sharegrid-0.1.0.jar --spring.profiles.active=demo --server.address=127.0.0.1
```

Run Maven and Java from backend so the relative config import resolves. PostgreSQL with PostGIS listens on 127.0.0.1:5435 and persists in the Compose volume. Flyway runs at startup. Changing DB_PASSWORD in .env alone does not rotate credentials on an existing volume. Use docker compose stop to stop services without removing data.

In a second terminal start the website.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- -H 127.0.0.1
```

Use [the local site](http://127.0.0.1:3000) consistently with this hostname. The Next rewrite reads API_ORIGIN at build time, defaulting to http://127.0.0.1:8080. Register at /auth/register with a test address. Open [Mailpit](http://127.0.0.1:8025) on this machine to verify email or recover a password. The demo profile routes mail to local SMTP on port 1025. Keep the inbox private. Never expose the demo profile or Mailpit publicly.

## Administrator bootstrap

Public registration has five roles. To create a local reviewer, register a separate individual donor account, verify it and sign out. A trusted database operator can run `docker compose exec db psql -U sharegrid -d sharegrid` and execute the following after replacing the sample address. Check that exactly one row changed.

```sql
UPDATE accounts SET role='ADMIN'
WHERE email='reviewer@example.test' AND verified AND role='INDIVIDUAL_DONOR';
```

Sign back in at /auth/login. Check registration evidence against the issuing authority before approving a manager. Rejected managers can submit corrections. Review decisions are recorded. Never promote an account solely because someone requests it.

## Deployment configuration

Set DB_URL, DB_USER, DB_PASSWORD, JWT_SECRET (at least 32 random bytes), APP_ORIGIN (HTTPS origin without trailing slash), SMTP_HOST, SMTP_PORT, MAIL_FROM and Spring mail credentials through environment secrets. Use SPRING_MAIL_USERNAME, SPRING_MAIL_PASSWORD and SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true for authenticated SMTP. Production requires STARTTLS and secure cookies. Keep the API behind the same origin. A gateway should enforce request-size and rate limits. See ARCHITECTURE.md for map key setup and quotas. No embedded Google APIs are loaded in this phase.

## Verification

Stop any previous API process before packaging on Windows so it releases the JAR. The Maven package step includes PostgreSQL migration, session, institution, donation, concurrency, upload and access tests. Stop the frontend dev server and keep the demo API running. In frontend run the following.

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd run start -- -H 127.0.0.1
```

In another terminal inside frontend run npm.cmd test. Playwright uses installed Microsoft Edge against the running production build. Set BROWSER_CHANNEL to chrome for installed Chrome. Review responsive screenshots in frontend/test-results. Keep generated reports out of source control because test data can contain one-time links. On Unix use sh mvnw and npm instead of Windows command wrappers.

## Images

Local demo photography comes from Pexels [volunteers](https://www.pexels.com/photo/6591154/), [groceries](https://www.pexels.com/photo/6591162/), [box](https://www.pexels.com/photo/6591164/) and [rice](https://www.pexels.com/photo/4110251/), plus Unsplash [knitwear](https://images.unsplash.com/photo-1434389677669-e08b4cac3105) and [notebook](https://images.unsplash.com/photo-1531346680769-a1d79b57de5c).

## Frontend foundation

Use category, neighborhood and text filters together. Saved requests persist in this browser. Clear saved removes all local bookmarks after confirmation. The sample needs demo has three requests. Its pagination appears above six results and is exercised with an expanded response in tests only.

Shared controls live under frontend/components/ui. See DESIGN.md for the public APIs and layout rules. Role layouts and image selection are tested in an isolated browser fixture with no public route. They provide no account access or file storage.

The browser tests create randomly named local test accounts and messages. Use a dedicated development database and local Mailpit. The frontend test suite uses the built CSS, so rebuild before running it. The dev dependencies esbuild and axe-core bundle the isolated fixture and check WCAG A and AA rules. Run a second engine from frontend with both servers running.

```powershell
npx.cmd playwright install firefox
$env:BROWSER_CHANNEL = 'firefox'
npm.cmd test
Remove-Item Env:BROWSER_CHANNEL
```

Playwright replaces screenshots on each run. Inspect keyboard focus, theme contrast and layout at each width. Automated scans do not certify accessibility.