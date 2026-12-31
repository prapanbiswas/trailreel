# Trailreel

Turns a Google Maps Timeline or GPX file into an animated journey video in your browser.

**Live:** https://trailreel.space/ · **Developer:** [Prapan Biswas](https://prapan.is-a.dev/)
Plain HTML, CSS and JavaScript. No install and no build step.

## Features

- 20 mood presets with previews, up to six trail colours, line, beacon and font styles
- Your look and named styles are saved in the browser
- Illustrated export guide in the upload dialog
- See `SEO.md` for the keyword plan

## Run

In this folder:

    python -m http.server 8000

Open http://localhost:8000. Double-clicking index.html does not work, because browsers block it.
To deploy, upload the folder to Cloudflare Pages or GitHub Pages.

## Map layers (Map tab)

| Layer | Provider | Terms to check |
|---|---|---|
| Street | OpenStreetMap | https://operations.osmfoundation.org/policies/tiles/ |
| Satellite | Sentinel-2 cloudless 2016, EOX (CC BY-SA 4.0) | https://s2maps.eu |
| Terrain | OpenTopoMap (CC-BY-SA) | https://opentopomap.org |
| No map | none | |
| Custom | any https `{z}/{x}/{y}` tile address | your provider's |

- Keep the credit line visible; it is burned into each video.
- The OpenStreetMap tile servers are donation-funded, forbid bulk downloading and offline use, and can
  block heavy users. Their policy does not mention video. For a public site with real traffic, use a paid
  or self-hosted tile provider through the Custom option.
- The satellite imagery is coarse (about 10 m), so it suits regional and country views, not streets.
- CC BY-SA layers may require you to share the video under the same licence.

## Not yet verified

Tests used stand-in map tiles and a stand-in MP4 library, because neither host was reachable here. Check:

1. All three map layers load.
2. An export plays in a normal video player. The MP4 library (Mediabunny) is fetched from jsDelivr at
   export time; if that fails, the video is recorded in real time.
3. Try your own Timeline file, on the phone you plan to use.

## Privacy

Your location file is not uploaded or stored. Map providers can see your IP address and which areas you view.
Hide zones remove points, but a line ending at a circle can hint at its centre, so offset the pin.

## Tests (optional)

    node tests/unit.mjs
    node tests/run.mjs    # needs Chrome and Playwright
