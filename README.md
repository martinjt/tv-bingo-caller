# TV bingo caller

Call the numbers from an admin page, show them on the TV. 90-ball (UK) or 75-ball (US), six TV themes, five sets of silly calls or your own, and a proper bingo caller's voice. No accounts. It is laid out like the quiz app, Thingamaquiz, and borrows its pages, casting, voices and animations.

| Address | What it is |
| --- | --- |
| `/` | Start a bingo, or go back to one of yours |
| `/host/CODE#key` | The admin page, where you press **Next number** |
| `/tv/CODE` | The presentation, for the TV. It only shows things |

## Play

1. On the home page, name the bingo, pick the theme, calls and balls, and press **Create bingo**.
2. On the admin page, press **Cast to TV**. Or open the TV view and choose Cast from Chrome's menu, or open the address shown in the TV's own browser.
3. Press **Next number**. When someone shouts, press **Bingo!** and check their ticket against the board.

Any number of bingos can run at once, each with its own code.

## Your own calls

On the admin page press **Add your own calls**. Type them in, paste a list, or choose a CSV or text file. **Download to edit** gives you all 90 as a CSV to change in a spreadsheet and load back in.

```
1, Rex ate my slipper
22, 🦆 Quack, quack
```

An emoji at the start becomes the picture on the TV. Numbers you leave out use a ready-made set. Your sets are kept in your browser, and a copy goes with each bingo that uses them.

## The caller's voice

With `ELEVENLABS_API_KEY` set, ElevenLabs speaks the calls. Every request asks for a "cheeky, upbeat bingo hall caller" in the voice's own accent: see `tone` in `voice.js`. On the home or admin page, pick one voice, an accent, or random for each number. On the admin page you can also tick which voices random picks from.

The TV speaks whenever one is showing the bingo. If there is none, or its browser is holding sound back until someone clicks it, the admin device speaks instead. Without a key, the device's own voice is used.

Clips are saved in `DATA_DIR`, so each call is only paid for once per voice. Anyone who can reach the site can use the voice, so there is a daily limit.

## Casting

**Cast to TV** uses the browser's built-in casting, which needs Chrome and an https address. Browsers on iPhone cannot cast web pages: mirror the TV view with AirPlay instead.

If Chrome on Android finds no Chromecast, registering with Google may help:

1. Host this over https, at an address the Chromecast itself can open. Some use Google's DNS and so cannot see names that exist only on your home network.
2. Sign up at the [Cast developer console](https://cast.google.com/publish) (a one-off $5) and choose **Add New Application**, then **Custom Receiver**, with the URL `https://your-address/tv/CAST`.
3. Choose **Add New Device** and enter your Chromecast's serial number. Wait 15 minutes, then restart it.
4. Set `CAST_APP_ID` to the application ID you are given and restart this app.

## Run it

```sh
npm install
npm start        # http://localhost:3000
npm test
```

Or use Docker: `docker compose up -d --build`, with any settings in `.env`. TVs and phones cannot reach `localhost`, so open the site using this computer's network address.

| Variable | Default | What it does |
| --- | --- | --- |
| `PUBLIC_URL` | none | The address people use, such as `https://example.com/bingo` |
| `ELEVENLABS_API_KEY` | none | Speak the calls with ElevenLabs |
| `ELEVENLABS_MODEL` | `eleven_v4` | Which ElevenLabs model to use |
| `ELEVENLABS_DAILY_CHARACTERS` | `20000` | The most to have spoken in a day |
| `CAST_APP_ID` | none | Cast through a registered Google Cast app |
| `PORT` | `3000` | Port to listen on |
| `DATA_DIR` | `./data`, `/data` in Docker | Where bingos and clips are saved |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | none | Send traces here (OTLP over HTTP, port 4318) |

Run one instance only, as live bingos are in its memory.

### Releases

Pushing a version tag runs the tests, then builds the image and publishes it to `ghcr.io/martinjt/tv-bingo-caller`:

```sh
git tag v1.2.3
git push origin v1.2.3
```

`v1.2.3` is published as `1.2.3`, `1.2` and `latest`. Pre-releases such as `v1.2.3-rc.1` only get their exact version. Every page shows the version in its corner, or `dev` if the image was not built from a tag.

## Who can control a bingo

Anyone with its admin link, which has the key after the `#`. The browser that started it remembers the link. The four-letter code only lets people watch. Bingos are deleted after two days unused.

## Add a theme or a set of calls

- Calls: `public/calls.js`. Each set is 90 lines, an emoji and a call, in number order.
- Themes: a block of colours in `public/themes.css`, a name in `THEMES` in `public/calls.js`, and artwork in `public/decor.js`.
