import { WOOD_MEDIA } from './woodTextures';

export const CARD_STYLE_MODELS = [
  { num: '01', id: 'apothecary-drawer', title: 'Apothecary Drawer' },
  { num: '02', id: 'shoji-kumiko', title: 'Shoji & Kumiko' },
  { num: '03', id: 'dovetail-box', title: 'Dovetail Box' },
  { num: '04', id: 'luthier-soundboard', title: 'Luthier Soundboard' },
  { num: '05', id: 'workshop-clipboard', title: 'Workshop Clipboard' },
  { num: '06', id: 'tambour-rolltop', title: 'Tambour Roll-Top' },
  { num: '07', id: 'live-edge-bowtie', title: 'Live-Edge & Bowtie' },
  { num: '08', id: 'mortise-pegged-beam', title: 'Mortise & Pegged Beam' },
  { num: '09', id: 'marquetry-parquet', title: 'Marquetry Parquet' },
  { num: '10', id: 'stamped-crate', title: 'Stamped Timber Crate' },
];

export function getCardStyleForBucket(minuteBucket) {
  const total = CARD_STYLE_MODELS.length;
  const safeBucket = Number.isFinite(Number(minuteBucket)) ? Math.floor(Number(minuteBucket)) : 0;
  const idx = ((safeBucket % total) + total) % total;
  return CARD_STYLE_MODELS[idx];
}

export const WOOD_TEXTURE_CSS_VARS = {
  '--vc-tex-walnut': `url(${WOOD_MEDIA.grainWalnut})`,
  '--vc-tex-oak': `url(${WOOD_MEDIA.oak})`,
  '--vc-tex-maple': `url(${WOOD_MEDIA.maple})`,
  '--vc-tex-cedar': `url(${WOOD_MEDIA.cedar})`,
  '--vc-tex-smoked': `url(${WOOD_MEDIA.smoked})`,
};
