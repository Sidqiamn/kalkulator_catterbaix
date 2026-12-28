/* Gambar kalkulator (ember kecil & ikon toko) dimuat dan didekode selama intro,
   jadi langsung tampil saat "Hitung kebutuhan" diklik. */
import emberSm from '../assets/img/ember-sm.webp';
import lokasi from '../assets/icons/lokasi.webp';
import shopee from '../assets/icons/shopee.webp';
import tokopedia from '../assets/icons/tokopedia.webp';
import whatsapp from '../assets/icons/whatsapp.webp';
import { holdIntro } from './intro.js';

const keep = [emberSm, tokopedia, shopee, whatsapp, lokasi].map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});

holdIntro(Promise.allSettled(keep.map((img) => img.decode())), 5000);
