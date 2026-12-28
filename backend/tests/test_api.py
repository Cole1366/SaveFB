import asyncio
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from backend.main import (
    ExtractRequest,
    ExtractResponse,
    FacebookRedirectHandler,
    FacebookUrllibRH,
    FacebookYoutubeDL,
    RATE_LIMIT_REQUESTS,
    _extract_video,
    download,
    extract,
    enforce_rate_limit,
    is_safe_facebook_network_url,
    validate_facebook_url,
)


async def _request_body(body):
    return {"type": "http.request", "body": body, "more_body": False}


class FacebookUrlValidationTests(unittest.TestCase):
    def test_accepts_supported_facebook_hosts(self):
        for url in (
            "https://www.facebook.com/reel/12345",
            "https://m.facebook.com/watch/?v=12345",
            "https://web.facebook.com/share/v/1CTyPY2e7Y/",
            "https://fb.watch/abc123/",
        ):
            with self.subTest(url=url):
                self.assertEqual(validate_facebook_url(url), url)

    def test_rejects_non_facebook_or_unsafe_urls(self):
        for url in (
            "http://www.facebook.com/watch?v=12345",
            "https://facebook.com.attacker.example/watch?v=12345",
            "https://attacker.example/?url=https://facebook.com/video",
            "https://user@facebook.com/watch?v=12345",
            "https://facebook.com:8443/watch?v=12345",
        ):
            with self.subTest(url=url):
                with self.assertRaises(HTTPException) as raised:
                    validate_facebook_url(url)
                self.assertEqual(raised.exception.status_code, 422)

    def test_network_allowlist_blocks_non_facebook_redirect_targets(self):
        self.assertTrue(is_safe_facebook_network_url("https://scontent.example.fbcdn.net/video"))
        self.assertFalse(is_safe_facebook_network_url("https://attacker.example/video"))
        self.assertFalse(is_safe_facebook_network_url("http://www.facebook.com/video"))

    def test_redirect_handler_rejects_external_redirects(self):
        from urllib.request import Request

        request = Request("https://www.facebook.com/reel/12345")
        handler = FacebookRedirectHandler()
        with self.assertRaises(ValueError):
            handler.redirect_request(
                request,
                response=None,
                code=302,
                message="Found",
                headers={},
                new_url="https://attacker.example/redirected",
            )

    def test_rate_limit_rejects_the_ninth_request_in_a_window(self):
        client_key = "backend-test-rate-limit"
        for _ in range(RATE_LIMIT_REQUESTS):
            enforce_rate_limit(client_key)
        with self.assertRaises(HTTPException) as raised:
            enforce_rate_limit(client_key)
        self.assertEqual(raised.exception.status_code, 429)

    def test_ytdlp_uses_the_restricted_network_handler(self):
        with FacebookYoutubeDL({"quiet": True}) as downloader:
            self.assertIsInstance(
                downloader._request_director.handlers["Urllib"],
                FacebookUrllibRH,
            )


class VideoFormatTests(unittest.TestCase):
    def test_returns_only_muxed_formats_and_prefers_mp4(self):
        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, _url, download):
                self.assert_download_disabled(download)
                return {
                    "title": "Authorized sample",
                    "thumbnail": "https://example.test/thumbnail.jpg",
                    "duration": 12,
                    "formats": [
                        {
                            "format_id": "video-only",
                            "height": 1080,
                            "ext": "mp4",
                            "vcodec": "avc1",
                            "acodec": "none",
                            "url": "https://scontent.example.fbcdn.net/video-only",
                        },
                        {
                            "format_id": "webm-muxed",
                            "height": 720,
                            "ext": "webm",
                            "vcodec": "vp9",
                            "acodec": "opus",
                            "url": "https://scontent.example.fbcdn.net/webm",
                        },
                        {
                            "format_id": "mp4-muxed",
                            "height": 480,
                            "ext": "mp4",
                            "vcodec": "avc1",
                            "acodec": "mp4a",
                            "filesize": 1000,
                            "url": "https://scontent.example.fbcdn.net/mp4",
                        },
                        {
                            "format_id": "external-muxed",
                            "height": 360,
                            "ext": "mp4",
                            "vcodec": "avc1",
                            "acodec": "mp4a",
                            "url": "https://attacker.example/video",
                        },
                    ],
                }

            @staticmethod
            def assert_download_disabled(download):
                if download is not False:
                    raise AssertionError("Metadata extraction must not download the source.")

        with patch("backend.main.FacebookYoutubeDL", FakeYoutubeDL):
            result = _extract_video("https://www.facebook.com/reel/12345")

        self.assertEqual([item["format_id"] for item in result["formats"]], ["mp4-muxed", "webm-muxed"])
        self.assertEqual(result["formats"][0]["quality"], "480p")

    def test_includes_facebook_sd_hd_formats_without_codec_metadata(self):
        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, _url, download):
                if download is not False:
                    raise AssertionError("Metadata extraction must not download the source.")
                return {
                    "title": "Public Facebook share video",
                    "thumbnail": None,
                    "duration": 12,
                    "formats": [
                        {
                            "format_id": "sd",
                            "ext": "mp4",
                            "url": "https://video.example.fbcdn.net/sd",
                        },
                        {
                            "format_id": "hd",
                            "ext": "mp4",
                            "url": "https://video.example.fbcdn.net/hd",
                        },
                        {
                            "format_id": "audio-only",
                            "ext": "m4a",
                            "vcodec": "none",
                            "acodec": "mp4a",
                            "url": "https://video.example.fbcdn.net/audio",
                        },
                    ],
                }

        with patch("backend.main.FacebookYoutubeDL", FakeYoutubeDL):
            result = _extract_video("https://web.facebook.com/share/v/1CTyPY2e7Y/")

        self.assertEqual([item["format_id"] for item in result["formats"]], ["hd", "sd"])
        self.assertEqual([item["quality"] for item in result["formats"]], ["HD", "SD"])


class ExtractEndpointTests(unittest.TestCase):
    def test_health_endpoint_is_available(self):
        from backend.main import health

        self.assertEqual(asyncio.run(health()), {"status": "ok"})

    def test_rejects_invalid_url_before_extraction(self):
        from starlette.requests import Request

        request = Request({"type": "http", "client": ("127.0.0.1", 1234)})
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(extract(ExtractRequest(url="https://attacker.example/video"), request))

        self.assertEqual(raised.exception.status_code, 422)

    def test_extract_response_accepts_fractional_video_duration(self):
        response = ExtractResponse.model_validate(
            {
                "success": True,
                "title": "Public video",
                "thumbnail": None,
                "duration": 16.725,
                "formats": [
                    {
                        "format_id": "hd",
                        "quality": "HD",
                        "extension": "mp4",
                        "filesize": None,
                        "url": "https://video.example.fbcdn.net/video",
                    }
                ],
            }
        )

        self.assertEqual(response.duration, 16.725)

    def test_download_endpoint_streams_selected_format_as_attachment(self):
        from starlette.requests import Request

        payload = b"fake-mp4-stream"

        class FakeUpstream:
            headers = {"Content-Length": str(len(payload))}

            def __init__(self):
                self.remaining = payload
                self.closed = False

            def read(self, size):
                chunk, self.remaining = self.remaining[:size], self.remaining[size:]
                return chunk

            def close(self):
                self.closed = True

        upstream = FakeUpstream()
        body = b"url=https%3A%2F%2Fweb.facebook.com%2Fshare%2Fv%2F123%2F&format_id=hd"
        request = Request(
            {
                "type": "http",
                "method": "POST",
                "path": "/api/download",
                "headers": [
                    (b"content-type", b"application/x-www-form-urlencoded"),
                    (b"user-agent", b"SaveFB test browser"),
                ],
                "client": ("192.0.2.44", 1234),
            },
            receive=lambda: _request_body(body),
        )

        async def collect(response):
            return b"".join([chunk async for chunk in response.body_iterator])

        with (
            patch(
                "backend.main._extract_video",
                return_value={
                    "formats": [
                        {
                            "format_id": "hd",
                            "extension": "mp4",
                            "url": "https://video.example.fbcdn.net/video",
                        }
                    ]
                },
            ),
            patch("backend.main._open_video_stream", return_value=upstream) as open_stream,
        ):
            response = asyncio.run(download(request))
            streamed_bytes = asyncio.run(collect(response))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["content-disposition"], 'attachment; filename="SaveFB-video.mp4"')
        self.assertEqual(response.headers["content-type"], "video/mp4")
        self.assertEqual(open_stream.call_args.args[1], "SaveFB test browser")
        self.assertEqual(open_stream.call_args.args[2], "https://web.facebook.com/share/v/123/")
        self.assertEqual(streamed_bytes, payload)
        self.assertTrue(upstream.closed)


if __name__ == "__main__":
    unittest.main()
