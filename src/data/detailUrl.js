/**
 * 「もっと詳しく」の外部リンク先を決める。
 * refUrl があればそれ、無ければ日本語ウェブ検索（日本語名優先）。
 * @param {{name:string, nameJa?:string|null, refUrl?:string|null}} opening
 * @returns {string}
 */
export function detailUrl(opening) {
  if (opening.refUrl) return opening.refUrl
  const term = (opening.nameJa || opening.name) + ' チェス 定跡'
  return 'https://www.google.com/search?q=' + encodeURIComponent(term)
}
