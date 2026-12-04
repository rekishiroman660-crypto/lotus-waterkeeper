"""Check both harvest outcomes in a fresh Chromium browser on the cloud runner."""
import functools
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(os.environ.get("GAME_ROOT", "."))
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(SimpleHTTPRequestHandler, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        expect(page.locator("#lastDrop")).to_be_hidden()
        for stage_number, turns in enumerate([7, 18, 35], start=1):
            page.locator("#go").click()
            schedule = page.evaluate("""() => {
              const turns = [];
              for (const tile of WaterGarden.courses[stage].path) {
                let mask = board.masks[tile];
                while (mask !== board.solution[tile]) {
                  turns.push(tile);
                  mask = WaterGarden.rotate(mask);
                }
              }
              return turns;
            }""")
            for tile in schedule:
                page.locator(".pad button").nth(tile).click()
            expect(page.locator("#moves")).to_have_text(str(turns))
            if stage_number < 3:
                expect(page.locator("#lastDrop")).to_be_hidden()
        expect(page.locator("#fields .watered")).to_have_count(2)
        expect(page.locator("#go")).to_be_hidden()
        page.locator("#keepDrop").press("Enter")
        expect(page.locator("#gateTitle")).to_have_text("An empty basket downstream")
        expect(page.locator("#fields .watered")).to_have_count(2)
        expect(page.locator("#records li")).to_have_count(0)
        page.locator("#go").click()
        expect(page.locator("#gateTitle")).to_have_text("The last drop")
        page.locator("#shareDrop").press("Space")
        expect(page.locator("#gateTitle")).to_have_text("Harvest on all three banks")
        expect(page.locator("#fields.harvested .watered")).to_have_count(3)
        expect(page.locator("#records li")).to_have_count(1)
        page.locator("#go").click()
        expect(page.locator("#lastDrop")).to_be_hidden()
        expect(page.locator("#stage")).to_contain_text("Field 1 of 3")
        expect(page.locator("#moves")).to_have_text("0")
        page.reload()
        expect(page.locator("#records li")).to_have_count(1)
        assert not errors, errors
        browser.close()
        print("PASS: cumulative turns 7/18/35, upstream failed, downstream harvested 3, retry worked, exactly one persisted record, zero browser errors.")
finally:
    server.shutdown()
    server.server_close()
