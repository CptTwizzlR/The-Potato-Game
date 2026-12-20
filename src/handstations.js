// Bordsmått delas mellan modellen, föremålens placering och siktytorna.
export const CHECK_SCALE = { x: 0, y: .99, z: 1.14, w: .34, d: .30 };
export const BAG_SLOT_X = [-0.56, -0.29];
export const BAG_SLOT_Z = [0.915, 1.175];
// Separata platser för två eller fyra portioner, även i den dubbla svetsen.
export const bagInputSlot = (i) => [BAG_SLOT_X[i % 2], 0.99, BAG_SLOT_Z[Math.floor(i / 2)]];

// Påfyllningsytan och dess sikte delar läge. I Plan B ryms den innanför hyllans bredd.
export const shopStockOffset = (place) => place.shopDivider ? -0.22 : -0.85;
