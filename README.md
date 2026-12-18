# ShareGrid

Give More. Waste Less. Connect Communities.

Phase 1 provides a read-only Bengaluru demonstration. All three requests are fictional. Bookmarks live in browser storage. No accounts, collections or live donations are enabled.

## Local setup

Use Node 22.16 and JDK 21–24 with JAVA_HOME configured. Initial installs need internet access. From the repository root in PowerShell, start the API in one terminal.

```powershell
Set-Location backend
.\mvnw.cmd package
java -jar target/sharegrid-0.1.0.jar --spring.profiles.active=demo --server.address=127.0.0.1
```

In a second terminal start the website.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- -H 127.0.0.1
```

Open http://127.0.0.1:3000. The Next rewrite uses http://127.0.0.1:8080 by default. Set API_ORIGIN before building to change it. No database is required for the demo.

## Verification

The Maven package step includes MockMvc access tests. Stop the frontend dev server and keep the demo API running. In frontend run the following.

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd run start -- -H 127.0.0.1
```

In another terminal inside frontend run npm.cmd test. Playwright uses installed Microsoft Edge against the running production build. Set BROWSER_CHANNEL to chrome for installed Chrome. Review responsive screenshots in frontend/test-results. On Unix use sh mvnw and npm instead of Windows command wrappers.

## Images

Local demo photography comes from Pexels [volunteers](https://www.pexels.com/photo/6591154/), [groceries](https://www.pexels.com/photo/6591162/), [box](https://www.pexels.com/photo/6591164/) and [rice](https://www.pexels.com/photo/4110251/), plus Unsplash [knitwear](https://images.unsplash.com/photo-1434389677669-e08b4cac3105) and [notebook](https://images.unsplash.com/photo-1531346680769-a1d79b57de5c).
