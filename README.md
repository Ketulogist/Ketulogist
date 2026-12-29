# Ketulogist
Sidereal birth charts, live transits, BNN progression, a sky wheel, numerology grids and prashna with the running hora. A static website: serve this folder as it is.

All calculations run in the visitor's browser. Clients sign in with Google, and the charts they save are stored in Supabase, where row level security lets each client reach only their own. The key in account.js is the public one.

## Third-party parts
- astronomy.js: Astronomy Engine 2.1.19, MIT License, in the file
- sky.js: stars and constellation figures from d3-celestial 0.7.35, BSD 3-Clause License, in the file
- supabase.js: supabase-js 2.121.0, MIT License, Copyright (c) 2020 Supabase
- cities.json: places from [GeoNames](https://www.geonames.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reduced to larger places
- fonts/: Mukta, Rozha One, Khand, Yatra One, Anek Latin and Kumbh Sans, SIL Open Font License, texts in the folder
