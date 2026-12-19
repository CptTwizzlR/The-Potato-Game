// Bordsmått delas mellan modellen, föremålens placering och siktytorna.
export const CHECK_IN = { x: -0.5, y: 0.941, z: 1.05, w: 0.47, d: 0.46 };
export const CHECK_SCALE = { x: 0, y: 0.975, z: 1.05, w: 0.28, d: 0.25 };
export const CHECK_OUT = { x: 0.49, y: 0.941, z: 1.05, w: 0.43, d: 0.41 };

export const BAG_OUT = { x: 0.55, y: 0.946, z: 1.09, w: 0.37, d: 0.58 };
export const BAG_SLOT_X = [-0.56, -0.29];
export const BAG_SLOT_Z = [0.915, 1.175];
// Separata platser för två eller fyra portioner, även i den dubbla svetsen.
export const bagInputSlot = (i) => [BAG_SLOT_X[i % 2], 0.961, BAG_SLOT_Z[Math.floor(i / 2)]];

// Påfyllningsytan och dess sikte delar läge. I Plan B ryms den innanför hyllans bredd.
export const shopStockOffset = (place) => place.shopDivider ? -0.22 : -0.85;
