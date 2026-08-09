import { CarTrim } from '@/types/car';

// Curated high-res automotive photography for guaranteed rendering
const BRAND_IMAGES: Record<string, Record<string, string>> = {
  bmw: {
    sedan: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop&q=80',
    suv: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=800&auto=format&fit=crop&q=80',
    coupe: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop&q=80',
  },
  tesla: {
    sedan: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop&q=80',
    suv: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop&q=80',
  },
  ford: {
    truck: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
    suv: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop&q=80',
    coupe: 'https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1551830820-330a71b99659?w=800&auto=format&fit=crop&q=80',
  },
  toyota: {
    sedan: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
    suv: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop&q=80',
    truck: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
  },
  chevrolet: {
    truck: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
    coupe: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&auto=format&fit=crop&q=80',
  },
  tata: {
    suv: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=80',
    default: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=80',
  },
};

const DEFAULT_CAR_IMAGE = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80';

export function getCarFallbackImage(brand?: string, bodyStyle?: string): string {
  const b = brand ? brand.toLowerCase().trim() : '';
  const s = bodyStyle ? bodyStyle.toLowerCase().trim() : '';

  if (b && BRAND_IMAGES[b]) {
    if (s.includes('suv') && BRAND_IMAGES[b].suv) return BRAND_IMAGES[b].suv;
    if (s.includes('coupe') && BRAND_IMAGES[b].coupe) return BRAND_IMAGES[b].coupe;
    if (s.includes('truck') && BRAND_IMAGES[b].truck) return BRAND_IMAGES[b].truck;
    if (s.includes('sedan') && BRAND_IMAGES[b].sedan) return BRAND_IMAGES[b].sedan;
    return BRAND_IMAGES[b].default;
  }

  if (s.includes('suv')) return 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop&q=80';
  if (s.includes('coupe')) return 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&auto=format&fit=crop&q=80';
  if (s.includes('truck')) return 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80';

  return DEFAULT_CAR_IMAGE;
}

export function getCarImageUrl(car?: Partial<CarTrim> | null): string {
  if (!car) return DEFAULT_CAR_IMAGE;

  const url = car.primary_image_url;
  // If url is missing, empty, or from an uncooperative external domain that returns 403
  if (!url || url.includes('parkers-images.bauersecure.com') || url.includes('edmunds-media.com')) {
    return getCarFallbackImage(car.brand, car.body_style);
  }

  return url;
}
