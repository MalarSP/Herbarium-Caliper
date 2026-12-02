"""Static integrity and serving verification for Herbarium Caliper."""

from pathlib import Path
import re
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent.parent


def check_html_scripts(html_path: Path) -> list[str]:
    html = html_path.read_text(encoding="utf-8")
    srcs = re.findall(r'<script[^>]+src="([^"]+)"', html)
    assert srcs, f"No <script> tags found in {html_path}"
    missing = []
    for src in srcs:
        target = (html_path.parent / src).resolve()
        if not target.exists():
            missing.append(str(target))
    assert not missing, f"Missing script references in {html_path}: {missing}"
    return srcs


def check_balanced_delimiters(js_path: Path) -> None:
    text = js_path.read_text(encoding="utf-8")
    stack = []
    pairs = {"{": "}", "(": ")", "[": "]"}
    closing = {v: k for k, v in pairs.items()}
    in_string = None
    in_line_comment = False
    in_block_comment = False
    escape = False

    i = 0
    while i < len(text):
        ch = text[i]
        nxt = text[i + 1] if i + 1 < len(text) else ""

        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
            i += 1
            continue

        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue

        if in_string:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == in_string:
                in_string = None
            i += 1
            continue

        if ch == "/" and nxt == "/":
            in_line_comment = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_block_comment = True
            i += 2
            continue
        if ch in ('"', "'", "`"):
            in_string = ch
            i += 1
            continue

        if ch in pairs:
            stack.append(ch)
        elif ch in closing:
            assert stack and stack[-1] == closing[ch], (
                f"Unbalanced delimiter {ch!r} in {js_path.name} at offset {i}"
            )
            stack.pop()
        i += 1

    assert not stack, f"Unclosed delimiters {stack} in {js_path.name}"


def check_http_endpoints() -> None:
    for path in ("/index.html", "/styles.css", "/tests/test-suite.html", "/src/main.js"):
        url = f"http://127.0.0.1:8765{path}"
        with urllib.request.urlopen(url, timeout=3) as resp:
            assert resp.status == 200, f"Unexpected HTTP {resp.status} for {url}"


def main() -> int:
    index_scripts = check_html_scripts(ROOT / "index.html")
    test_scripts = check_html_scripts(ROOT / "tests" / "test-suite.html")

    js_files = sorted((ROOT / "src").glob("*.js")) + [ROOT / "tests" / "logic.test.js"]
    for js in js_files:
        check_balanced_delimiters(js)

    if "--http" in sys.argv:
        check_http_endpoints()

    print(
        f"VERIFIED: {len(index_scripts)} app scripts, "
        f"{len(test_scripts)} test scripts, "
        f"{len(js_files)} JS files balanced"
        + (", HTTP 200 OK." if "--http" in sys.argv else ".")
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
