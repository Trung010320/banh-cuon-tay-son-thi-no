import rolls from '../assets/images/banh_cuon_truyen_thong_1794756285868-800.webp';
import platter from '../assets/images/combo_gia_dinh_1794756290303-800.webp';
import tea from '../assets/images/tra_tac_nuoc_sam_1794756290940-800.webp';
import ram from '../assets/images/cha_ram_nem_nuong_1794756291099-800.webp';
import special from '../assets/images/banh_cuon_dac_biet_1794756286716-800.webp';
import beef from '../assets/images/cha_bo_binh_dinh-800.webp';

export type Postcard = {
  photo: string;
  dish: string;
  rating: 1 | 2 | 3 | 4 | 5;
  message: string;
  name: string;
  city: string;
  stamp: 'tower' | 'boat' | 'palm';
};

/**
 * Real words from customers who agreed to be quoted, and nothing else. While this is empty, customers never
 * see the section (nor its link in the footer).
 */
const postcards: Postcard[] = [];

// Fictional copy, to look at the design on a development machine. It never reaches the built site.
const samplePostcards: Postcard[] = [
  {
    photo: rolls, rating: 5, dish: 'Bánh cuốn truyền thống', stamp: 'tower',
    message: 'Vừa cắn miếng đầu, nghe mùi thịt nướng là nhớ mấy bữa sáng ở quê.',
    name: 'Minh Thư', city: 'Quy Nhơn',
  },
  {
    photo: ram, rating: 5, dish: 'Chả ram và nem nướng', stamp: 'boat',
    message: 'Chả ram giòn rụm. Hai đứa cứ bảo để dành, vậy mà hết đĩa lúc nào chẳng hay.',
    name: 'Hoài An', city: 'Đà Nẵng',
  },
  {
    photo: platter, rating: 5, dish: 'Mẹt bánh cuốn gia đình', stamp: 'palm',
    message: 'Cả nhà quây quanh một mẹt bánh. Má gắp thêm rau, ba xin thêm chén nước chấm.',
    name: 'Thanh Hà', city: 'An Nhơn',
  },
  {
    photo: special, rating: 4, dish: 'Bánh cuốn đặc biệt', stamp: 'tower',
    message: 'Mình thích nhất miếng ram giòn giòn nằm giữa lớp bánh tráng mềm.',
    name: 'Gia Hân', city: 'Tây Sơn',
  },
  {
    photo: tea, rating: 4, dish: 'Trà tắc mật ong', stamp: 'boat',
    message: 'Ăn cuốn bánh xong nhấp ngụm trà tắc mát lạnh. Vị chua vừa tới, thơm mùi mật ong.',
    name: 'Anh Khoa', city: 'Nha Trang',
  },
  {
    photo: beef, rating: 5, dish: 'Chả bò Bình Định', stamp: 'palm',
    message: 'Chả bò thơm tiêu, cắt lát dày một chút rồi kẹp bánh mì là đúng ý mình.',
    name: 'Ngọc Mai', city: 'Hoài Nhơn',
  },
];

export const showingSamples = import.meta.env.DEV && postcards.length === 0;
export const shownPostcards: Postcard[] = import.meta.env.DEV && postcards.length === 0 ? samplePostcards : postcards;
