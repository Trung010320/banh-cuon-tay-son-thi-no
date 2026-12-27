import heroBanner from '../assets/images/hero_banh_cuon_tay_son_1794756288485.jpg';
import imgTruyenThong from '../assets/images/banh_cuon_truyen_thong_1794756285868.jpg';
import imgDacBiet from '../assets/images/banh_cuon_dac_biet_1794756286716.jpg';
import imgComboGiaDinh from '../assets/images/combo_gia_dinh_1794756290303.jpg';
import imgMonKem from '../assets/images/cha_ram_nem_nuong_1794756291099.jpg';
import imgDoUong from '../assets/images/tra_tac_nuoc_sam_1794756290940.jpg';
import imgChaBo from '../assets/images/cha_bo_binh_dinh.jpg';
import imgChaOtXiem from '../assets/images/cha_ot_xiem_xanh.jpg';
import imgChaThe from '../assets/images/cha_the_heo.jpg';
import imgChaRamTom from '../assets/images/cha_ram_tom_dat.jpg';

export const IMAGE_ASSET_MAP: Record<string, string> = {
  '/src/assets/images/hero_banh_cuon_tay_son_1794756288485.jpg': heroBanner,
  '/src/assets/images/banh_cuon_truyen_thong_1794756285868.jpg': imgTruyenThong,
  '/src/assets/images/banh_cuon_dac_biet_1794756286716.jpg': imgDacBiet,
  '/src/assets/images/combo_gia_dinh_1794756290303.jpg': imgComboGiaDinh,
  '/src/assets/images/cha_ram_nem_nuong_1794756291099.jpg': imgMonKem,
  '/src/assets/images/tra_tac_nuoc_sam_1794756290940.jpg': imgDoUong,
  '/src/assets/images/cha_bo_binh_dinh.jpg': imgChaBo,
  '/src/assets/images/cha_ot_xiem_xanh.jpg': imgChaOtXiem,
  '/src/assets/images/cha_the_heo.jpg': imgChaThe,
  '/src/assets/images/cha_ram_tom_dat.jpg': imgChaRamTom,
};

export const PRESET_IMAGE_OPTIONS = [
  {
    label: 'Bánh Cuốn Tây Sơn Truyền Thống',
    value: '/src/assets/images/banh_cuon_truyen_thong_1794756285868.jpg',
  },
  {
    label: 'Bánh Cuốn Tây Sơn Đặc Biệt',
    value: '/src/assets/images/banh_cuon_dac_biet_1794756286716.jpg',
  },
  {
    label: 'Combo Gia Đình / Mẹt Lớn',
    value: '/src/assets/images/combo_gia_dinh_1794756290303.jpg',
  },
  {
    label: 'Chả Ram & Nem Nướng',
    value: '/src/assets/images/cha_ram_nem_nuong_1794756291099.jpg',
  },
  {
    label: 'Trà Tắc & Đồ Uống',
    value: '/src/assets/images/tra_tac_nuoc_sam_1794756290940.jpg',
  },
  { label: 'Chả Bò Bình Định', value: '/src/assets/images/cha_bo_binh_dinh.jpg' },
  { label: 'Chả Ớt Xiêm Xanh', value: '/src/assets/images/cha_ot_xiem_xanh.jpg' },
  { label: 'Chả Thẻ Heo', value: '/src/assets/images/cha_the_heo.jpg' },
  { label: 'Chả Ram Tôm Đất', value: '/src/assets/images/cha_ram_tom_dat.jpg' },
];

export const HERO_BANNER_IMAGE = heroBanner;

export function resolveImageUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  return IMAGE_ASSET_MAP[trimmed] || trimmed;
}

/**
 * Smaller WebP copies of the shop's own photographs (800px and full width), so a phone on a slow line
 * gets a file at the size it is drawn. A photograph the shop adds by URL in the admin has none and
 * keeps its plain src.
 */
const WEBP_FILES = import.meta.glob('../assets/images/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const HERO_BANNER_KEY = '/src/assets/images/hero_banh_cuon_tay_son_1794756288485.jpg';

export function srcSetFor(url?: string | null): string | undefined {
  if (!url) return undefined;
  const match = url.trim().match(/^\/src\/assets\/images\/([\w-]+)\.jpg$/);
  if (!match) return undefined;
  const small = WEBP_FILES[`../assets/images/${match[1]}-800.webp`];
  const large = WEBP_FILES[`../assets/images/${match[1]}-1376.webp`];
  if (!small || !large) return undefined;
  const fullWidth = match[1].startsWith('hero_') ? 1376 : 1200;
  return `${small} 800w, ${large} ${fullWidth}w`;
}
