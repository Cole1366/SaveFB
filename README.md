# SaveFB

SaveFB is a responsive Facebook video link utility. It retrieves metadata and available video formats through `yt-dlp`; it does not store video files or provide access to private content. Use it only for videos you own or are authorized to download.

## Requirements

- Node.js 20.9 or later and npm
- Python 3.12 for the Vercel deployment target (Python 3.10+ locally)

## Local development on Windows 11

1. In PowerShell, create and activate a Python environment, then install the API dependencies:

   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r backend\requirements.txt
   ```

2. In one PowerShell window, run the FastAPI service:

   ```powershell
   python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
   ```

   Check `http://127.0.0.1:8000/api/health`.

3. In a second PowerShell window, install frontend dependencies and start Next.js:

   ```powershell
   Set-Location frontend
   npm install
   Copy-Item .env.example .env.local
   npm run dev
   ```

4. Open `http://localhost:3000`. To stop either service, press `Ctrl+C` in its PowerShell window.

The local API address can be changed with `NEXT_PUBLIC_API_BASE_URL`. In production, leave it unset so the app calls its same-origin `/api` endpoints.

To run both services through Vercel’s local router instead, run `npx vercel@latest dev --local` from the project root and open the URL it prints.

## Tests and checks

```powershell
python -m unittest discover -s backend\tests -v
Set-Location frontend
npm run lint
npm run build
```

The backend tests cover host validation, metadata-only extraction, and format filtering. A real extraction test requires a publicly accessible Facebook URL you are authorized to use; Facebook availability, geographic restrictions, and extractor changes can affect results.

## Vercel deployment

1. Push the project to GitHub and import this repository root into Vercel.
2. `vercel.json` declares two Vercel Services: Next.js in `frontend/` and FastAPI in `backend/`. Vercel Services are currently in beta and available on all plans; confirm that Services are enabled for the project.
3. Keep `NEXT_PUBLIC_API_BASE_URL` unset in Vercel. The `/api/*` rewrite routes to FastAPI, and all other paths route to Next.js.
4. Deploy, then verify `/api/health` and test with a public video you are authorized to download.

`backend/main.py` is the Python ASGI entrypoint; `backend/requirements.txt` supplies its dependencies. The Python function is limited to 10 seconds by the service configuration, with extraction itself capped at 8 seconds. The function only extracts metadata and returns temporary direct format links; it does not proxy or persist video bytes. The browser downloads from the video host, so those links can expire or be blocked by the host.

## Hosting and security limitations

- Video extraction depends on Facebook and `yt-dlp` behavior and is not guaranteed. No credentials, cookies, or private-video access are supported.
- The in-memory rate limit (8 requests per minute per observed client address) is per running function instance. Serverless instances do not share counters; robust global rate limiting would require shared storage.
- The Vercel Python function has finite execution time and package/runtime limits. This configuration intentionally fails fast; extraction may time out on slow or changed upstream responses. Large media is intentionally not streamed through the function. Verify current limits for the Vercel plan before deployment.
- The selected Python runtime package directories total about 28 MiB in the local environment; Vercel documents a 500 MiB standard uncompressed Python function bundle limit. The final deployed bundle size can differ.
- The API accepts HTTPS URLs only from a small exact Facebook hostname allowlist, rejects custom ports and embedded credentials, applies network timeouts, and never invokes a shell. Outbound yt-dlp requests and redirects are also restricted to HTTPS Facebook and Facebook media-host domains.
- This is an independent service and is not affiliated with Meta or Facebook. Users are responsible for rights and platform terms.
