import asyncio
import logging
import threading
import time
import urllib.request
from collections import defaultdict, deque
from typing import Any
from urllib.parse import urlparse

import yt_dlp
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from yt_dlp.networking._urllib import (
    DataHandler,
    FTPHandler,
    FileHandler,
    HTTPDefaultErrorHandler,
    HTTPErrorProcessor,
    HTTPHandler,
    ProxyHandler,
    RedirectHandler,
    UnknownHandler,
    UrllibRH,
)
from pydantic import BaseModel, Field
from yt_dlp.utils import DownloadError

logger = logging.getLogger("savefb")

FACEBOOK_HOSTS = {
    "facebook.com",
    "www.facebook.com",
    "m.facebook.com",
    "web.facebook.com",
    "fb.watch",
    "www.fb.watch",
}
FACEBOOK_NETWORK_DOMAINS = (
    "facebook.com",
    "fb.watch",
    "fbcdn.net",
    "fbcdn.com",
    "fbsbx.com",
)
EXTRACTION_TIMEOUT_SECONDS = 8
RATE_LIMIT_REQUESTS = 8
RATE_LIMIT_WINDOW_SECONDS = 60

app = FastAPI(title="SaveFB API", docs_url=None, redoc_url=None)
_rate_lock = threading.Lock()
_request_times: dict[str, deque[float]] = defaultdict(deque)
_last_rate_prune = 0.0


class ExtractRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2048)


class VideoFormat(BaseModel):
    format_id: str
    quality: str
    extension: str
    filesize: int | None
    url: str


class ExtractResponse(BaseModel):
    success: bool = True
    title: str
    thumbnail: str | None
    duration: float | None
    formats: list[VideoFormat]


def is_safe_facebook_network_url(value: str) -> bool:
    try:
        parsed = urlparse(value)
        hostname = parsed.hostname
        port = parsed.port
    except ValueError:
        return False

    return bool(
        parsed.scheme == "https"
        and hostname
        and any(
            hostname.lower() == domain or hostname.lower().endswith(f".{domain}")
            for domain in FACEBOOK_NETWORK_DOMAINS
        )
        and parsed.username is None
        and parsed.password is None
        and port in (None, 443)
    )


class FacebookRedirectHandler(RedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        redirected = super().redirect_request(request, response, code, message, headers, new_url)
        if redirected is not None and not is_safe_facebook_network_url(redirected.full_url):
            raise ValueError("Redirect target is not an allowed Facebook host.")
        return redirected


class FacebookUrllibRH(UrllibRH):
    RH_KEY = "Urllib"

    def _send(self, request):
        if not is_safe_facebook_network_url(request.url):
            raise ValueError("Request target is not an allowed Facebook host.")
        return super()._send(request)

    def _create_instance(self, proxies, cookiejar, legacy_ssl_support=None):
        opener = urllib.request.OpenerDirector()
        handlers = [
            ProxyHandler(proxies),
            HTTPHandler(
                debuglevel=int(bool(self.verbose)),
                context=self._make_sslcontext(legacy_ssl_support=legacy_ssl_support),
                source_address=self.source_address,
            ),
            urllib.request.HTTPCookieProcessor(cookiejar),
            DataHandler(),
            UnknownHandler(),
            HTTPDefaultErrorHandler(),
            FTPHandler(),
            HTTPErrorProcessor(),
            FacebookRedirectHandler(),
        ]
        if self.enable_file_urls:
            handlers.append(FileHandler())
        for handler in handlers:
            opener.add_handler(handler)
        opener.addheaders = []
        return opener


class FacebookYoutubeDL(yt_dlp.YoutubeDL):
    def build_request_director(self, handlers, preferences=None):
        return super().build_request_director([FacebookUrllibRH], preferences)


def validate_facebook_url(value: str) -> str:
    try:
        parsed = urlparse(value.strip())
        hostname = parsed.hostname
        port = parsed.port
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Enter a valid Facebook video link.") from exc

    if (
        parsed.scheme != "https"
        or hostname is None
        or hostname.lower() not in FACEBOOK_HOSTS
        or parsed.username is not None
        or parsed.password is not None
        or port not in (None, 443)
    ):
        raise HTTPException(
            status_code=422,
            detail="Use a public Facebook video, Reel, Watch, or fb.watch link.",
        )

    return value.strip()


def enforce_rate_limit(client_key: str) -> None:
    global _last_rate_prune
    now = time.monotonic()
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    with _rate_lock:
        if now - _last_rate_prune >= RATE_LIMIT_WINDOW_SECONDS:
            stale_clients = [
                key
                for key, timestamps in _request_times.items()
                if not timestamps or timestamps[-1] <= cutoff
            ]
            for key in stale_clients:
                del _request_times[key]
            _last_rate_prune = now

        requests = _request_times[client_key]
        while requests and requests[0] <= cutoff:
            requests.popleft()
        if len(requests) >= RATE_LIMIT_REQUESTS:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please wait a minute and try again.",
                headers={"Retry-After": str(RATE_LIMIT_WINDOW_SECONDS)},
            )
        requests.append(now)


def _extract_video(url: str) -> dict[str, Any]:
    options = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "skip_download": True,
        "socket_timeout": 4,
        "retries": 0,
        "extractor_retries": 0,
    }
    with FacebookYoutubeDL(options) as downloader:
        info = downloader.extract_info(url, download=False)
    if not info:
        raise ValueError("Video metadata was unavailable.")

    formats = []
    seen: set[tuple[str, str, str]] = set()
    source_formats = info.get("formats") or [info]
    for item in source_formats:
        video_codec = item.get("vcodec")
        audio_codec = item.get("acodec")
        direct_url = item.get("url")
        has_muxed_codecs = (
            video_codec not in (None, "none")
            and audio_codec not in (None, "none")
        )
        is_facebook_progressive_format = (
            video_codec is None
            and audio_codec is None
            and item.get("format_id") in ("sd", "hd")
            and item.get("ext") == "mp4"
        )
        if not direct_url or not (has_muxed_codecs or is_facebook_progressive_format):
            continue
        if not is_safe_facebook_network_url(str(direct_url)):
            logger.info("Skipping video format with a non-Facebook media URL")
            continue

        extension = item.get("ext") or "mp4"
        height = item.get("height")
        quality = (
            f"{height}p"
            if height
            else {"hd": "HD", "sd": "SD"}.get(
                item.get("format_id"),
                item.get("format_note") or item.get("format_id"),
            )
        )
        key = (str(quality), str(extension), str(item.get("format_id")))
        if key in seen:
            continue
        seen.add(key)
        formats.append(
            VideoFormat(
                format_id=str(item.get("format_id") or ""),
                quality=str(quality or "Available"),
                extension=str(extension),
                filesize=item.get("filesize") or item.get("filesize_approx"),
                url=str(direct_url),
            )
        )

    if not formats:
        raise ValueError("No direct video format with audio was available.")

    formats.sort(
        key=lambda item: (
            item.extension != "mp4",
            -int(item.quality[:-1])
            if item.quality.endswith("p") and item.quality[:-1].isdigit()
            else {"HD": -720, "SD": -480}.get(item.quality, 0),
        )
    )
    return {
        "success": True,
        "title": str(info.get("title") or "Facebook video"),
        "thumbnail": (
            info.get("thumbnail")
            if is_safe_facebook_network_url(str(info.get("thumbnail") or ""))
            else None
        ),
        "duration": info.get("duration"),
        "formats": [item.model_dump() for item in formats],
    }


def _friendly_extraction_error(error: Exception) -> tuple[int, str]:
    message = str(error).lower()
    if any(term in message for term in ("private", "login", "not authorized", "unavailable", "removed")):
        return 422, "This video is private, restricted, removed, or unavailable."
    if any(term in message for term in ("timed out", "timeout")):
        return 504, "Facebook took too long to respond. Please try again."
    if "unsupported url" in message or "not a facebook" in message:
        return 422, "This Facebook link is not supported."
    return 502, "Could not retrieve this video. Check the link and try again."


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/extract", response_model=ExtractResponse)
async def extract(body: ExtractRequest, request: Request) -> ExtractResponse:
    client_key = request.client.host if request.client else "unknown"
    enforce_rate_limit(client_key)
    url = validate_facebook_url(body.url)

    try:
        result = await asyncio.wait_for(
            run_in_threadpool(_extract_video, url),
            timeout=EXTRACTION_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError as exc:
        raise HTTPException(
            status_code=504,
            detail="Facebook took too long to respond. Please try again.",
        ) from exc
    except HTTPException:
        raise
    except (DownloadError, ValueError) as exc:
        status_code, message = _friendly_extraction_error(exc)
        logger.info("Video extraction rejected: %s", type(exc).__name__)
        raise HTTPException(status_code=status_code, detail=message) from exc
    except Exception as exc:
        logger.exception("Unexpected video extraction failure")
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve this video. Check the link and try again.",
        ) from exc

    return ExtractResponse.model_validate(result)
