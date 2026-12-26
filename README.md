# Ketulogist
Sidereal birth charts, live transits, hora, BNN progression and a sky wheel. A static website with no build step and no server: serve this folder as it is.

All calculations run in the visitor's browser. Saved charts stay in that browser (localStorage) and are not sent anywhere.

## Third-party parts
- astronomy.js: Astronomy Engine 2.1.19, MIT License, in the file
- sky.js: stars and constellation figures from d3-celestial 0.7.35, BSD 3-Clause License, in the file
- cities.json: places from [GeoNames](https://www.geonames.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reduced to larger places
- fonts/: Mukta and Rozha One, SIL Open Font License, texts in the folder
