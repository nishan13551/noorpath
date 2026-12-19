import { test as base } from '@playwright/test';
export { expect } from '@playwright/test';

// Pulse is the site's default design. Most tests check the classic interface,
// so they read saved settings as if the visitor had picked Classic, unless a
// test saves its own design. tests/designs.spec.ts checks the real default.
function pinClassic() {
  const read = Storage.prototype.getItem;
  let booted = false;
  setTimeout(() => { booted = true; }, 0);
  Storage.prototype.getItem = function (key: string) {
    const value = read.call(this, key);
    if (key !== 'noor:guest' && key !== 'noor:look') return value;
    // Tests' own setup scripts check for an empty store; the app reads later.
    if (value === null) return key === 'noor:look' || booted ? JSON.stringify({ layout: 'classic', layoutChosen: true, chosen: true }) : null;
    try {
      const saved = JSON.parse(value);
      if (saved && typeof saved === 'object' && !saved.layoutChosen && !saved.chosen) {
        return JSON.stringify({ layout: 'classic', ...saved, layoutChosen: true, chosen: true });
      }
    } catch {}
    return value;
  };
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(pinClassic);
    await use(context);
  },
});
