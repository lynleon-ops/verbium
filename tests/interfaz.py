import argparse
import functools
import http.server
import json
from pathlib import Path
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def compare(label, expected, actual, errors):
    if expected != actual:
        errors.append(f"{label}: esperado {expected!r}, observado {actual!r}")


def main():
    parser = argparse.ArgumentParser(description="Batería de interfaz de Verbium")
    parser.add_argument("--visible", action="store_true", help="Mostrar Chrome")
    parser.add_argument("--pausa", type=float, default=0, help="Segundos entre casos")
    args = parser.parse_args()
    cases = json.loads((ROOT / "tests" / "poemas.json").read_text(encoding="utf-8"))
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    failures = 0
    try:
        with tempfile.TemporaryDirectory(prefix="verbium-chrome-") as profile:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch_persistent_context(
                    profile, executable_path=CHROME, headless=not args.visible,
                    viewport={"width": 900, "height": 800},
                )
                try:
                    page = browser.pages[0] if browser.pages else browser.new_page()
                    page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="load")
                    editor = page.locator(".editor-box textarea")
                    for case in cases:
                        errors = []
                        try:
                            editor.fill(case["texto"])
                            page.get_by_role("button", name="Analizar").click()
                            results = page.locator(".results.is-visible")
                            results.wait_for(state="visible")
                            rows = results.locator(".scan-primary-row")
                            matrix_rows = results.locator(".rhythm-matrix-table tbody tr")
                            compare("cantidad de versos", len(case["versos"]), rows.count(), errors)
                            compare("filas de matriz", len(case["versos"]), matrix_rows.count(), errors)
                            for index, expected in enumerate(case["versos"]):
                                if index >= rows.count() or index >= matrix_rows.count():
                                    continue
                                row = rows.nth(index)
                                compare(f"verso {index + 1}, medida", expected["medida"],
                                        int(row.locator(".scan-primary-count").inner_text()), errors)
                                cells = matrix_rows.nth(index).locator("td")
                                if "acentos" in expected:
                                    accents = [i + 1 for i in range(cells.count())
                                               if "is-tonic" in (cells.nth(i).get_attribute("class") or "")]
                                    compare(f"verso {index + 1}, acentos", expected["acentos"], accents, errors)
                                for key, selector in (("division_contiene", ".scan-primary-division"),
                                                      ("ritmo_contiene", ".rhythm-grade")):
                                    if key in expected:
                                        actual = row.locator(selector).inner_text()
                                        if expected[key] not in actual:
                                            errors.append(f"verso {index + 1}, {key}: esperado {expected[key]!r}, observado {actual!r}")
                            if "tabla_contiene" in case:
                                actual = results.locator(".syl-table").inner_text()
                                if case["tabla_contiene"] not in actual:
                                    errors.append(f"tabla: esperado {case['tabla_contiene']!r}, observado {actual!r}")
                            if args.pausa:
                                time.sleep(args.pausa)
                            page.get_by_role("button", name="Limpiar").click()
                            compare("editor después de limpiar", "", editor.input_value(), errors)
                            compare("resultados visibles después de limpiar", False, results.is_visible(), errors)
                        except Exception as exc:
                            errors.append(f"error de interfaz: {exc}")
                        if errors:
                            failures += 1
                            print(f"FALLO: {case['nombre']}", flush=True)
                            for error in errors:
                                print(f"  - {error}", flush=True)
                        else:
                            print(f"OK: {case['nombre']}", flush=True)
                finally:
                    browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    print(f"Resultado: {len(cases) - failures}/{len(cases)} casos correctos.")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
