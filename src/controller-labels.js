// Gamepad API använder samma standardpositioner för DualSense och Xbox.
const xbox = { cross:'A', circle:'B', square:'X', triangle:'Y', l1:'LB', r1:'RB', l2:'LT', r2:'RT', create:'View', options:'Menu', l3:'LS', r3:'RS' };
const dualsense = { cross:'✕', circle:'○', square:'□', triangle:'△', l1:'L1', r1:'R1', l2:'L2', r2:'R2', create:'Create', options:'Options', l3:'L3', r3:'R3' };
const classes = { cross:'x',circle:'o',square:'s',triangle:'t',l1:'l1',r1:'r1',l2:'l2',r2:'r2',create:'cr',options:'cr',l3:'r3',r3:'r3' };
export function controllerFamily(id = '') {
  return /xbox|x-box|xinput|x-input|x360|045e|microsoft/i.test(id) ? 'xbox' : 'dualsense';
}
export const controllerLabel = (family, button) => (family==='xbox'?xbox:dualsense)[button] || button;
export const controllerGlyph = (family, button) => `<i class="ps ${classes[button] || ''}" data-pad-button="${button}">${controllerLabel(family,button)}</i>`;
// Triggers can report an analogue value before the browser sets pressed.
export function standardButton(gp, index) {
  const b=gp.buttons[index];
  return !!(b && (b.pressed || ((index===6 || index===7) && b.value>=.5)));
}
