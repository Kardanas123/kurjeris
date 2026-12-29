# Panevėžys

Run `node scripts/fetchPanevezysData.js` from the project root to refresh the snapshot. Serve via server.cjs. After changing src/city, run `node scripts/buildCity.js`. Deploy public/game and public/data. The data are © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). Coordinates are metres east and south of 55.731, 24.355. The renderer translates them into the game's existing projection. The original simulation still owns collisions, traffic signals and routes. Unspecified heights, facade types and lamp positions are estimates.

Visual references only, no photographs bundled. [Commons](https://commons.wikimedia.org/wiki/Category:Panev%C4%97%C5%BEys)

- [Square and pitched roofs](https://www.panevezysnow.lt/uploads/Products/product_287/dji_0080_1665494746.jpg)
- [Apartment bays and balconies](https://aruodas-img.dgn.lt/object_67_131606441/panevezys-klaipedos-klaipedos-g.jpg)
- [Industrial cladding](https://static.capital.lt/files/39/photos/004/847/075/files/for_export.jpg)
- [Detached houses](https://aruodas-img.dgn.lt/object_67_127752641/panevezys-rozes-eglyno-g.jpg)
- [Locker cabinets](https://www.tv3.lt/Uploads/UGallery/photos/03/99/96/87/039996876517ae42d05da39c6d671553.jpg)

Check `world.renderStats().totalCalls` after the scene has loaded. The count includes the shadow, reflection and postprocessing passes. This is not a frame time measurement.
