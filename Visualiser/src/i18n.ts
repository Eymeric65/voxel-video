// French (the video's language), English, Japanese. The language is ?lang= (eymeric.me passes
// the page's), else the visitor's last choice, else the browser's, else French.
export const LANGS = { fr: 'FR', en: 'EN', ja: '日本語' } as const
export type Lang = keyof typeof LANGS
const STORE = 'islands.lang'

export function initialLang(): Lang {
  const asked = new URLSearchParams(location.search).get('lang')
  if (asked && asked in LANGS) return asked as Lang
  try {
    const saved = localStorage.getItem(STORE)
    if (saved && saved in LANGS) return saved as Lang
  } catch { /* storage blocked */ }
  const nav = navigator.language.slice(0, 2)
  return (nav in LANGS ? nav : 'fr') as Lang
}

export function rememberLang(lang: Lang) {
  try { localStorage.setItem(STORE, lang) } catch { /* not kept, fine */ }
  document.documentElement.lang = lang
  const url = new URL(location.href) // a shared link keeps the language
  url.searchParams.set('lang', lang)
  history.replaceState(null, '', url)
}

export const articleUrl = (lang: Lang) => `https://eymeric.me/${lang}/chauquest/procedural-islands/`

const T = {
  eyebrow: { fr: 'Chauquest · Labo', en: 'Chauquest · Lab', ja: 'Chauquest · ラボ' },
  title: { fr: "Générateur d'îles", en: 'Island generator', ja: '島ジェネレーター' },
  intro: {
    fr: "Chaque île sort d'une seed : du bruit de Perlin et du bruit de valeur mélangés, puis découpés en biomes. Tout est calculé dans votre navigateur, par un port TypeScript de main.py.",
    en: "Every island comes from a seed: Perlin and value noise mixed together, then cut into biomes. It's all computed in your browser, by a TypeScript port of main.py.",
    ja: '島はすべて1つのシードから生まれます。パーリンノイズとバリューノイズを混ぜて、バイオームに分けています。計算はすべてブラウザの中で、main.pyをTypeScriptに移植したもので行っています。',
  },
  article: { fr: "Lire l'article", en: 'Read the article', ja: '記事を読む' },
  youtube: { fr: 'La chaîne YouTube', en: 'YouTube channel', ja: 'YouTubeチャンネル' },
  code: { fr: 'Le code', en: 'The code', ja: 'コード' },
  seed: { fr: 'Seed', en: 'Seed', ja: 'シード' },
  randomSeed: { fr: 'Une seed au hasard', en: 'A random seed', ja: 'ランダムなシード' },
  size: { fr: 'Taille', en: 'Size', ja: 'サイズ' },
  heightScale: { fr: 'Relief', en: 'Height scale', ja: '高さ' },
  settings: { fr: 'Réglages du terrain', en: 'Terrain settings', ja: '地形の設定' },
  reset: { fr: 'Réinitialiser', en: 'Reset', ja: 'リセット' },
  water_line: { fr: "Niveau de l'eau", en: 'Water line', ja: '水面' },
  shore_line: { fr: 'Rivage', en: 'Shore line', ja: '海岸線' },
  mountain_start: { fr: 'Début des montagnes', en: 'Mountain start', ja: '山の始まり' },
  mountain_end: { fr: 'Fin des montagnes', en: 'Mountain end', ja: '山の終わり' },
  grass_line: { fr: "Limite de l'herbe", en: 'Grass line', ja: '草の境界' },
  snow_line: { fr: 'Limite de la neige', en: 'Snow line', ja: '雪線' },
  base_strength: { fr: 'Force de la base', en: 'Base strength', ja: 'ベースの強さ' },
  value_strength: { fr: 'Force des montagnes', en: 'Mountain strength', ja: '山の強さ' },
  land_bias: { fr: 'Biais terre / mer', en: 'Land bias', ja: '陸のバイアス' },
  generate: { fr: "Générer l'île", en: 'Generate the island', ja: '島を生成' },
  hint: {
    fr: "La vue 3D utilise la heightmap après le post-traitement. En dessous : le rendu ombré, les biomes bruts, et ce que chaque bruit apporte.",
    en: 'The 3D view uses the post-processed heightmap. Below: the shaded render, the raw biomes, and what each noise brings.',
    ja: '3Dビューは後処理したハイトマップを使っています。下には、陰影付きの描画、加工前のバイオーム、それぞれのノイズの寄与があります。',
  },
  view3d: { fr: 'Vue 3D', en: '3D view', ja: '3Dビュー' },
  noData: { fr: "Pas encore d'île", en: 'No island yet', ja: 'まだ島がありません' },
  generating: { fr: "Génération de l'île", en: 'Generating the island', ja: '島を生成中' },
  failed: { fr: 'La génération a échoué', en: 'Generation failed', ja: '生成に失敗しました' },
  shaded: { fr: 'Terrain ombré', en: 'Shaded terrain', ja: '陰影付きの地形' },
  raw: { fr: 'Biomes bruts', en: 'Raw biomes', ja: '加工前のバイオーム' },
  perlin: { fr: 'Part du bruit de Perlin', en: 'Perlin noise share', ja: 'パーリンノイズの寄与' },
  value: { fr: 'Part du bruit de valeur', en: 'Value noise share', ja: 'バリューノイズの寄与' },
  // status line
  idle: { fr: 'Préparation de la génération…', en: 'Getting ready…', ja: '生成の準備中…' },
  loading: { fr: "Génération de l'île {n} × {n}…", en: 'Generating a {n} × {n} island…', ja: '{n} × {n} の島を生成中…' },
  ready: { fr: 'Île générée : {n} × {m}', en: 'Island generated: {n} × {m}', ja: '島を生成しました：{n} × {m}' },
  badInput: {
    fr: 'Choisissez une seed entière et une taille entre 64 et 1024.',
    en: 'Pick a whole-number seed and a size between 64 and 1024.',
    ja: 'シードは整数、サイズは64から1024の間で選んでください。',
  },
  notReady: { fr: "Le worker de génération n'est pas prêt.", en: "The generation worker isn't ready.", ja: '生成用のワーカーがまだ準備できていません。' },
  workerError: { fr: 'Erreur inattendue dans le worker.', en: 'Unexpected error in the worker.', ja: 'ワーカーで予期しないエラーが発生しました。' },
} satisfies Record<string, Record<Lang, string>>

export type Key = keyof typeof T

export function t(lang: Lang, key: Key, vars: Record<string, string | number> = {}) {
  return T[key][lang].replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? ''))
}
