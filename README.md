# Pathfinder
Starts blank and maps only where you go. No sample map, no demo movement.

    npm install && npm test && npm run build && npm run preview

Phone: drag `dist` onto https://app.netlify.com/drop (or any HTTPS host), then Add to Home Screen / Install app. Open once online before going offline.

## Features
Blank 3D map built from your path; GPS mapping outdoors; step and compass walking; manual Step/Turn; stairs and slope entry; markers; position fix at a marker; return-to-start guidance; elevation profile; saved maps; undo; export/import.

## Tracking
Steps: gravity-removed, adaptive detection. Compass: smoothed. GPS: Kalman filter with jump and standstill rejection. Step length can be set from a measured walk.

## Limits
GPS needs HTTPS, location permission, the app open and the screen on; fixes worse than 25 m are ignored. Map +y is north. Sensor tracking is a step counter plus compass: it drifts and is untested on real devices. Height comes from your ground setting. Walls and rooms are never guessed. Not for safety or emergency use.

Not included: GLB import, navigation graph, accounts/sync, Playwright suite.
