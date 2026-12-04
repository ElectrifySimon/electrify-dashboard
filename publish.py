#!/usr/bin/env python3
"""Build the gated index.html for the demand profiles dashboard.

The plain page lives in plain/index.html (gitignored). On first run it is seeded
from a plain index.html; afterwards every run re-encrypts from that copy, so the
served index.html is always the Staticrypt document.
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLAIN = HERE / "plain" / "index.html"
TEMPLATE = HERE / "gate-template.html"


def check_passphrase() -> str:
    p = HERE / ".passphrase"
    if not p.exists():
        sys.exit("missing .passphrase (mode 600, gitignored)")
    if oct(p.stat().st_mode)[-3:] != "600":
        sys.exit(".passphrase must be mode 600")
    phrase = p.read_text().strip()
    if len(phrase) < 6:
        sys.exit("passphrase too short")
    return phrase


def seed_plain() -> None:
    if PLAIN.exists():
        return
    current = (HERE / "index.html").read_text()
    if "staticrypt" in current:
        sys.exit("index.html is already gated and plain/index.html is missing; restore the source first")
    PLAIN.parent.mkdir(exist_ok=True)
    shutil.copy(HERE / "index.html", PLAIN)
    print("seeded plain/index.html from index.html")


def build_template() -> Path:
    stock = next(Path.home().glob(".npm/_npx/*/node_modules/staticrypt/lib/password_template.html"), None)
    if stock is None:
        sys.exit("stock staticrypt template not found; run npx staticrypt once")
    raw = stock.read_text()
    head_end = raw.index("<style>")
    script_start = raw.index("<script>")
    tail = raw[script_start:]

    css = """
            :root {
                --bg: #f5f7fa; --surface: #fff; --ink: #0f172a; --muted: #64748b;
                --line: #e2e8f0; --blue: #0073a7; --blue-ink: #005f89; --rail: #0e1b2a;
            }
            * { box-sizing: border-box; }
            html, body { height: 100%; margin: 0; }
            body {
                background: var(--bg); color: var(--ink);
                font-family: Figtree, "Helvetica Neue", Arial, sans-serif;
                -webkit-font-smoothing: antialiased;
                display: flex; align-items: center; justify-content: center; padding: 26px;
            }
            .gate-card {
                width: 100%; max-width: 470px; background: var(--surface);
                border: 1px solid var(--line); border-radius: 14px; padding: 36px 34px 32px;
                box-shadow: 0 20px 50px -34px rgba(15, 23, 42, .5);
            }
            .gate-eyebrow {
                display: flex; align-items: center; gap: 10px;
                font-size: 11px; font-weight: 700; letter-spacing: .16em;
                text-transform: uppercase; color: var(--muted); margin: 0 0 20px;
            }
            .gate-eyebrow b { color: var(--blue); font-weight: 800; letter-spacing: .18em; }
            .gate-eyebrow i { flex: 1; height: 1px; background: var(--line); }
            .gate-title { font-size: 24px; line-height: 1.24; font-weight: 700; letter-spacing: -.015em; margin: 0 0 9px; }
            .gate-instructions { font-size: 15px; color: var(--muted); margin: 0 0 24px; }
            .staticrypt-password-container {
                position: relative; background: #fff; border: 1px solid #cbd5e1;
                border-radius: 10px; margin: 0 0 18px;
            }
            .staticrypt-password-container:focus-within {
                border-color: var(--blue); box-shadow: 0 0 0 3px rgba(0, 115, 167, .12);
            }
            .staticrypt-form input, .staticrypt-password-container input {
                width: 100%; border: 0; outline: 0; background: transparent;
                font-family: inherit; font-size: 16px; color: var(--ink);
                padding: 14px 46px 14px 14px;
            }
            .staticrypt-toggle-password-visibility {
                position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
                width: 24px; height: 24px; padding: 9px; opacity: .55; cursor: pointer; box-sizing: content-box;
            }
            .staticrypt-decrypt-button {
                width: 100%; border: 0; border-radius: 10px; cursor: pointer;
                background: var(--blue); color: #fff; font-family: inherit;
                font-size: 15.5px; font-weight: 600; padding: 14px 18px;
            }
            .staticrypt-decrypt-button:hover, .staticrypt-decrypt-button:focus { background: var(--blue-ink); }
            label.staticrypt-remember { display: none; }
            .gate-note { font-size: 12.8px; color: var(--muted); margin: 20px 0 0; line-height: 1.5; }
            .staticrypt-spinner-container { height: 100%; display: flex; align-items: center; justify-content: center; }
            .staticrypt-spinner {
                width: 26px; height: 26px; border-radius: 50%;
                border: 2.5px solid var(--line); border-right-color: var(--blue);
                animation: spinner-border .8s linear infinite;
            }
            @keyframes spinner-border { to { transform: rotate(360deg); } }
            .hidden { display: none !important; }
            @media (max-width: 480px) { .gate-card { padding: 28px 22px 24px; } .gate-title { font-size: 21px; } }
"""

    body = """
        <div id="staticrypt_loading" class="staticrypt-spinner-container">
            <div class="staticrypt-spinner"></div>
        </div>

        <div id="staticrypt_content" class="hidden">
            <div class="gate-card">
                <h1 class="gate-title">/*[|template_title|]*/0</h1>
                <p class="gate-instructions">/*[|template_instructions|]*/0</p>

                <form id="staticrypt-form" action="#" method="post">
                    <div class="staticrypt-password-container">
                        <input id="staticrypt-password" type="password" name="password" placeholder="/*[|template_placeholder|]*/0" autofocus />
                        <img class="staticrypt-toggle-password-visibility" alt="/*[|template_toggle_show|]*/0" title="/*[|template_toggle_show|]*/0"
                             src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgNTEyIj48cGF0aCBkPSJNMzguOCA1LjFDMjguNC0zLjEgMTMuMy0xLjIgNS4xIDkuMlMtMS4yIDM0LjcgOS4yIDQyLjlsNTkyIDQ2NGMxMC40IDguMiAyNS41IDYuMyAzMy43LTQuMXM2LjMtMjUuNS00LjEtMzMuN0w1MjUuNiAzODYuN2MzOS42LTQwLjYgNjYuNC04Ni4xIDc5LjktMTE4LjRjMy4zLTcuOSAzLjMtMTYuNyAwLTI0LjZjLTE0LjktMzUuNy00Ni4yLTg3LjctOTMtMTMxLjFDNDY1LjUgNjguOCA0MDAuOCAzMiAzMjAgMzJjLTY4LjIgMC0xMjUgMjYuMy0xNjkuMyA2MC44TDM4LjggNS4xeiIvPjwvc3ZnPg==" />
                    </div>
                    <label id="staticrypt-remember-label" class="staticrypt-remember hidden">
                        <input id="staticrypt-remember" type="checkbox" name="remember" />
                        /*[|template_remember|]*/0
                    </label>
                    <input type="submit" class="staticrypt-decrypt-button" value="/*[|template_button|]*/0" />
                </form>

                <p class="gate-note">Decryption runs in your browser. The passphrase is never sent anywhere.</p>
            </div>
        </div>

        """

    html = raw[:head_end] + "<style>" + css + "        </style>\n    </head>\n\n    <body>\n" + body + tail
    TEMPLATE.write_text(html)
    return TEMPLATE


def main() -> None:
    seed_plain()
    if os.environ.get("PLA_GATE", "0") != "1":
        shutil.copy(PLAIN, HERE / "index.html")
        (HERE / ".nojekyll").write_text("")
        print("open:", (HERE / "index.html").stat().st_size, "bytes")
        return

    phrase = check_passphrase()
    tpl = build_template()

    work = HERE / "_build"
    if work.exists():
        shutil.rmtree(work)
    (work / "assets").mkdir(parents=True)
    shutil.copy(PLAIN, work / "index.html")
    for item in (HERE / "assets").iterdir():
        if item.is_file():
            shutil.copy(item, work / "assets" / item.name)

    env = dict(os.environ, npm_config_loglevel="silent")
    subprocess.run([
        "npx", "--yes", "staticrypt@3.5.4", str(work / "index.html"),
        "--password", phrase, "--short",
        "--directory", str(HERE / "_enc"),
        "--remember", "0",
        "--template", str(tpl),
        "--template-title", "Demand profiles dashboard",
        "--template-instructions", "Enter the passphrase to open the dashboard.",
        "--template-placeholder", "Passphrase",
        "--template-button", "Open the dashboard",
        "--template-error", "That passphrase did not open the dashboard.",
        "--template-toggle-show", "Show passphrase",
        "--template-toggle-hide", "Hide passphrase",
    ], check=True, env=env, stdout=subprocess.DEVNULL)

    shutil.copy(HERE / "_enc" / "index.html", HERE / "index.html")
    dst = HERE / "assets"
    for item in (HERE / "assets").iterdir():
        pass
    (HERE / ".nojekyll").write_text("")
    print("gated:", (HERE / "index.html").stat().st_size, "bytes")


if __name__ == "__main__":
    main()
