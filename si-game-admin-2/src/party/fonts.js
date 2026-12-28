const FAMILIES = ['Dela Gothic One', 'Rubik']

export const loadFonts = onReady => {
  Promise.all(FAMILIES.map(family => document.fonts.load(`40px "${family}"`, 'Аб1'))).then(onReady, () => undefined)
}
