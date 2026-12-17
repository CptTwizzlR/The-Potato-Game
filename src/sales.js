// Läsmodell för externa kartongordrar. Butikskunder är ett helt separat försäljningsflöde.
import { G } from './state.js';
import { BUYERS } from './config.js';
import { hasResearch } from './skills.js';

export const wholesaleOpen = () => hasResearch('wholesaleorders');

export const orderBuyerOpen = (id) => !!BUYERS[id] && G.orderRepPeak >= BUYERS[id].rep;
export const orderBuyerLikes = (id, rid) => !!BUYERS[id] && (!BUYERS[id].likes || BUYERS[id].likes.includes(rid));
