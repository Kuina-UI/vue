const combiningMarkPattern = /\p{M}/gu

/** Lower the case and drop the accents of a text, so that "cafe" finds "Café". */
export function normalizeSearchText(searchedText: string) {
  return searchedText.normalize('NFD').replace(combiningMarkPattern, '').toLocaleLowerCase().trim()
}
