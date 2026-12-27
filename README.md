# Wrench Bay

An incremental car repair shop game in three.js (portrait / mobile-first), sibling of Noodle Harbor.
Customers drop off broken cars; you drive them onto a lift, fetch the right parts, wrench until they are fixed,
collect the cash, then buy lifts, part stations, staff and upgrades until the garage runs itself.

```bash
npm install
npm run dev        # http://localhost:5190 (also on your LAN, so you can open it on a phone)
npm run build      # static build in dist/
```

Mobile or Browser view: the title screen asks how to play (in a browser; the iOS app is always the phone view).
**Mobile** is the portrait phone frame centred in the window. **Browser** fills the whole window with the same camera,
so you see much more of the garage and the town to each side, and plays well with the keyboard. Pick with a click or
the left / right keys, then PLAY (Enter); the choice is remembered, pre-selected next time, and can be switched any
time in the pause menu (Esc). `?view=mobile` / `?view=browser` forces one and skips the question (`src/core/view.js`).

Controls: drag anywhere for the floating joystick (touch or mouse), or WASD / arrow keys. Esc pauses (or closes the open panel). Stand in a ring to
interact: next to a waiting car to hop in and drive it, in front of a station to grab parts, in front of a lifted
car to deliver parts and repair, on a yellow pad to pay for an unlock, on the teal pad for upgrades.

Dev tools: `?dev` adds an in-game panel to edit every stat, tune the balance live, jump to any stage of the game and
hide the HUD (`?nohud` starts with a clean screen). See `docs/dev-tool.md`.

Debug: `?autoplay` skips the title; `?nogame` boots only the environment + UI; `?cam=x,z` pins the camera;
`?uitest` spawns sample UI; `window.__game` has `teleport(x,z)`, `giveCash(n)`, `spawnCar()`, `unlockAll()`...;
`/src/models/lab.html` shows every model (`tools/asset-check/README.md`).
Layout, prices and balance all live in `src/config.js`. Game design and module contracts: `CONTRACTS.md`.

## iOS app

The same game ships as a native iOS app through [Capacitor](https://capacitorjs.com): the Xcode project in `ios/`
loads the built `dist/` in a full-screen web view. The browser version is unchanged; native-only behaviour lives in
`src/core/platform.js` and is skipped on the web.

```bash
npm run ios          # build, copy into ios/, open Xcode (then pick a simulator or your iPhone and press Run)
npm run ios:sync     # build + copy only (after changing the game)
npm run ios:run      # build, copy and run on a simulator / device from the terminal
npm run ios:dev      # live reload: the app loads the Vite dev server (phone and Mac on the same network)
```

Needs Xcode. Running on a real iPhone needs your Apple ID selected under Signing & Capabilities; TestFlight and the
App Store need a paid Apple Developer account. App id: `com.caisergan.wrenchbay` (`capacitor.config.json`).

What the app adds: saves mirrored to native storage (iOS can clear a web view's localStorage), save + pause sound
when the app goes to the background and offline earnings when it comes back, haptics, portrait lock, no status bar,
bundled font (works offline), app icon and launch screen.

Icon and launch screen: `resources/icon.png` is rendered from the game's models by `src/models/icon.html` (run
`npm run dev`, save that page's canvas, 1024x1024, without an alpha channel). `resources/splash.png` and
`splash-dark.png` are the logo centred on a 2732x2732 background. After changing either:
`npx capacitor-assets generate --ios`.

