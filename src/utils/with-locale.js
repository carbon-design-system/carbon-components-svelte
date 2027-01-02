// @ts-check

/**
 * Pass the locale on with the params of a text, for the numbers in it.
 *
 * @template {string} Id
 * @template {object} Params
 * @param {(id: Id, params: Params) => string} translate
 * @param {string | undefined} locale
 * @returns {(id: Id, params: Params) => string}
 */
export function withLocale(translate, locale) {
  return (id, params) => translate(id, { ...params, locale });
}
