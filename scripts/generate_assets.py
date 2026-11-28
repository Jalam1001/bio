#!/usr/bin/env python3
"""Regenerate cv.pdf and og-image.png from the bio page and monogram."""

from __future__ import annotations

import http.server
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
CV_PATH = ROOT / "cv.pdf"
RESEARCH_PDF = ROOT / "research-bio.pdf"
OG_PATH = ROOT / "og-image.png"


OG_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    @font-face {
      font-family: Inter;
      src: local("Inter"), local("Inter Variable");
      font-weight: 100 900;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background: #f7f6f2;
      color: #1a1a1a;
      font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 1200px;
      height: 630px;
      box-sizing: border-box;
      padding: 72px 88px;
      display: flex;
      align-items: center;
      gap: 56px;
      background:
        linear-gradient(#f7f6f2, #f7f6f2) padding-box,
        linear-gradient(#f7f6f2, #f7f6f2);
      border-bottom: 16px solid #1a4a8a;
      position: relative;
    }
    .mono {
      width: 220px;
      height: 220px;
      flex: 0 0 220px;
    }
    .copy { min-width: 0; }
    h1 {
      margin: 0 0 16px;
      font-size: 84px;
      line-height: 1.05;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: #12233f;
    }
    p {
      margin: 0;
      font-size: 30px;
      line-height: 1.35;
      color: #3d3d3d;
      font-weight: 500;
    }
    p.affiliation {
      margin-top: 18px;
      color: #1a4a8a;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="card">
    <svg class="mono" viewBox="0 0 220 220" role="img" aria-label="JA">
      <circle cx="110" cy="110" r="110" fill="#1a4a8a"/>
      <text x="110" y="122" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
            font-weight="700" font-size="84" fill="#ffffff">JA</text>
    </svg>
    <div class="copy">
      <h1>Javed Alam</h1>
      <p>Professor Emeritus</p>
      <p>Civil &amp; Environmental Engineering</p>
      <p class="affiliation">Youngstown State University</p>
    </div>
  </div>
</body>
</html>
"""


def start_server(directory: Path, port: int) -> http.server.HTTPServer:
    os.chdir(directory)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):  # noqa: A003
            return

    httpd = http.server.HTTPServer(("127.0.0.1", port), Handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


def main() -> None:
    port = 8765
    httpd = start_server(ROOT, port)
    base = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # CV from the live page content and print stylesheet
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            page.emulate_media(media="print")
            page.goto(f"{base}/index.html", wait_until="networkidle", timeout=30000)
            page.pdf(
                path=str(CV_PATH),
                format="Letter",
                print_background=True,
                prefer_css_page_size=True,
                margin={"top": "0", "bottom": "0", "left": "0", "right": "0"},
            )
            page.close()

            # Detailed research bio PDF
            research = browser.new_page(viewport={"width": 1280, "height": 900})
            research.emulate_media(media="print")
            research.goto(f"{base}/research-bio.html", wait_until="networkidle", timeout=30000)
            research.pdf(
                path=str(RESEARCH_PDF),
                format="Letter",
                print_background=True,
                prefer_css_page_size=True,
                display_header_footer=True,
                header_template="<div></div>",
                footer_template=(
                    "<div style=\"font-size:9px;width:100%;padding:0 0.7in;color:#555;"
                    "display:flex;justify-content:space-between;font-family:system-ui,sans-serif\">"
                    "<span>JAVED ALAM | ACADEMIC BIOGRAPHY</span>"
                    "<span class=\"pageNumber\"></span></div>"
                ),
                margin={"top": "0.65in", "bottom": "0.75in", "left": "0.7in", "right": "0.7in"},
            )
            research.close()

            # Open Graph image
            og = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
            og_file = ROOT / "_og_card.html"
            og_file.write_text(OG_HTML)
            try:
                og.goto(f"{base}/_og_card.html", wait_until="networkidle", timeout=30000)
                og.locator(".card").screenshot(path=str(OG_PATH), type="png")
            finally:
                og_file.unlink(missing_ok=True)
            og.close()
            browser.close()
    finally:
        httpd.shutdown()

    print(f"Wrote {CV_PATH} ({CV_PATH.stat().st_size} bytes)")
    print(f"Wrote {RESEARCH_PDF} ({RESEARCH_PDF.stat().st_size} bytes)")
    print(f"Wrote {OG_PATH} ({OG_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
