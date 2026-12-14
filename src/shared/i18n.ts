export type AppLanguage = 'en' | 'kn';
export type LanguageCode = AppLanguage;

const KEY_DICT: Record<AppLanguage, Record<string, string>> = {
  en: {
    'nav.marketplace': 'Marketplace',
    'nav.cutting3d': '3D Fish Cutting',
    'nav.customerHub': 'Customer Hub',
    'nav.fishermanHub': 'Fisherman Hub',
    'nav.orders': 'Orders',
    'nav.seller': 'Seller Portal',
    'nav.rider': 'Rider Portal',
    'nav.admin': 'Admin Console',
    'nav.cart': 'Cart',
    'nav.login': 'Sign In',
    'nav.logout': 'Sign Out',
    'hero.headline': 'Buy Exactly the Fish You Want.',
    'hero.tagline': 'Buy a Piece of the Catch – Fresh, Fair and Transparent.',
    'hero.ctaExplore': 'Explore Fish',
    'hero.cta3d': 'Open Full 3D Cutter',
    'section.nearby': 'Featured Fresh Catches in Mangalore',
    'section.popular': 'Popular Fish in Mangalore',
    'section.howItWorks': 'How FishPick Works',
  },
  kn: {
    'nav.marketplace': 'ಮಾರುಕಟ್ಟೆ',
    'nav.cutting3d': '3D ಮೀನು ಕತ್ತರಿಸುವಿಕೆ',
    'nav.customerHub': 'ಗ್ರಾಹಕ ಕೇಂದ್ರ',
    'nav.fishermanHub': 'ಮೀನುಗಾರ ಕೇಂದ್ರ',
    'nav.orders': 'ಆರ್ಡರ್‌ಗಳು',
    'nav.seller': 'ಮಾರಾಟಗಾರ',
    'nav.rider': 'ರೈಡರ್ ಪೋರ್ಟಲ್',
    'nav.admin': 'ಆಡಳಿತ ಕನ್ಸೋಲ್',
    'nav.cart': 'ಕಾರ್ಟ್',
    'nav.login': 'ಲಾಗಿನ್',
    'nav.logout': 'ಲಾಗೌಟ್',
    'hero.headline': 'ನಿಮಗೆ ಬೇಕಾದ ಮೀನನ್ನೇ ನಿಖರವಾಗಿ ಖರೀದಿಸಿ.',
    'hero.tagline': 'ತಾಜಾ, ನ್ಯಾಯಯುತ ಮತ್ತು ಪಾರದರ್ಶಕ ಮೀನು ಖರೀದಿ.',
    'hero.ctaExplore': 'ಮೀನುಗಳನ್ನು ನೋಡಿ',
    'hero.cta3d': 'ಪೂರ್ಣ 3D ಕಟರ್ ತೆರೆಯಿರಿ',
    'section.nearby': 'ಮಂಗಳೂರಿನ ಪ್ರಮುಖ ತಾಜಾ ಮೀನುಗಳು',
    'section.popular': 'ಮಂಗಳೂರಿನ ಜನಪ್ರಿಯ ಮೀನುಗಳು',
    'section.howItWorks': 'ಫಿಶ್‌ಪಿಕ್ ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
  },
};

export function translate(lang: LanguageCode, key: string): string {
  return KEY_DICT[lang]?.[key] ?? KEY_DICT.en[key] ?? key;
}

/**
 * Exact full-string Kannada translations covering every page, modal, dropdown,
 * button, heading, paragraph, seeded description, and status label in FISHPICK.
 */
const EXACT_KN_PHRASES: Record<string, string> = {
  // Brand & Page Titles
  'FISHPICK': 'ಫಿಶ್‌ಪಿಕ್',
  'FISHPICK — Fresh Fish. Your Choice. Delivered. | Mangalore Seafood Marketplace':
    'ಫಿಶ್‌ಪಿಕ್ — ತಾಜಾ ಮೀನು. ನಿಮ್ಮ ಆಯ್ಕೆ. ಮನೆ ಬಾಗಿಲಿಗೆ. | ಮಂಗಳೂರು ಮೀನು ಮಾರುಕಟ್ಟೆ',
  'Switch between English and Kannada': 'ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡದ ನಡುವೆ ಬದಲಿಸಿ',

  // Navbar
  'Marketplace': 'ಮಾರುಕಟ್ಟೆ',
  '3D Fish Cutting': '3D ಮೀನು ಕತ್ತರಿಸುವಿಕೆ',
  'Customer Hub': 'ಗ್ರಾಹಕ ಕೇಂದ್ರ',
  'Fisherman Hub': 'ಮೀನುಗಾರ ಕೇಂದ್ರ',
  'Rider Portal': 'ರೈಡರ್ ಪೋರ್ಟಲ್',
  'Admin Console': 'ಆಡಳಿತ ಕನ್ಸೋಲ್',
  'Cart': 'ಕಾರ್ಟ್',
  'Sign In': 'ಲಾಗಿನ್',
  'Sign Out': 'ಲಾಗೌಟ್',
  'Sign out': 'ಲಾಗೌಟ್',

  // Homepage — Hero
  'Mangalore, Karnataka · Bunder Harbour to Kitchen Direct':
    'ಮಂಗಳೂರು, ಕರ್ನಾಟಕ · ಬಂದರು ಹಾರ್ಬರ್‌ನಿಂದ ನೇರವಾಗಿ ನಿಮ್ಮ ಅಡುಗೆಮನೆಗೆ',
  'Buy Exactly the Fish You Want.': 'ನಿಮಗೆ ಬೇಕಾದ ಮೀನನ್ನೇ ನಿಖರವಾಗಿ ಖರೀದಿಸಿ.',
  'Buy a Piece of the Catch – Fresh, Fair and Transparent. Inspect whole coastal catches in interactive 3D, slice cross-sectional steaks, and reserve your exact pieces straight from verified Mangalore fishermen.':
    'ತಾಜಾ, ನ್ಯಾಯಯುತ ಮತ್ತು ಪಾರದರ್ಶಕ ಮೀನು ಖರೀದಿ. ಕರಾವಳಿಯ ಸಂಪೂರ್ಣ ತಾಜಾ ಮೀನುಗಳನ್ನು ಸಂವಾದಾತ್ಮಕ 3D ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ, ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ಸ್ಟೇಕ್ ತುಂಡುಗಳನ್ನು ನೋಡಿ ಮತ್ತು ಪರಿಶೀಲಿತ ಮಂಗಳೂರು ಮೀನುಗಾರರಿಂದ ನಿಖರವಾದ ತುಂಡುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ.',
  'Explore Fish': 'ಮೀನುಗಳನ್ನು ನೋಡಿ',
  'Open Full 3D Cutter': 'ಪೂರ್ಣ 3D ಕಟರ್ ತೆರೆಯಿರಿ',
  'Search Surmai, Seer, Tuna, Pomfret, Bangude...': 'ಅಂಜಲ್, ಸುರ್ಮೈ, ಟ್ಯೂನಾ, ಮಾಂಜಿ, ಬಂಗುಡೆ ಹುಡುಕಿ...',
  'Search': 'ಹುಡುಕಿ',
  '10–14 True 3D Steak Meshes': '10–14 ನೈಜ 3D ಸ್ಟೇಕ್ ತುಂಡುಗಳು',
  'Cut Only After Order': 'ಆರ್ಡರ್ ನಂತರವೇ ಕತ್ತರಿಸುವಿಕೆ',
  'Live Weighing Proof': 'ನೇರ ತೂಕದ ಪುರಾವೆ',
  'Live 3D Preview · 8 kg Mangalore Kingfish (Anjal)': 'ನೇರ 3D ಮುನ್ನೋಟ · 8 ಕೆಜಿ ಮಂಗಳೂರು ಅಂಜಲ್ ಮೀನು',
  'Drag to rotate 360° · Click any horizontal steak to lift it':
    '360° ತಿರುಗಿಸಲು ಎಳೆಯಿರಿ · ಯಾವುದೇ ಅಡ್ಡ ಸ್ಟೇಕ್ ಅನ್ನು ಮೇಲಕ್ಕೆತ್ತಲು ಕ್ಲಿಕ್ ಮಾಡಿ',
  'Animate Slice': 'ಕತ್ತರಿಸುವಿಕೆ ತೋರಿಸಿ',
  'Pick & Buy Steaks': 'ಸ್ಟೇಕ್ ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತು ಖರೀದಿಸಿ',

  // Homepage — Featured Catches & How It Works
  'Featured Fresh Catches in Mangalore': 'ಮಂಗಳೂರಿನ ಪ್ರಮುಖ ತಾಜಾ ಮೀನುಗಳು',
  'View full marketplace': 'ಸಂಪೂರ್ಣ ಮಾರುಕಟ್ಟೆ ನೋಡಿ',
  'Transparent Harbour-to-Home Flow': 'ಬಂದರಿನಿಂದ ಮನೆಗೆ ಪಾರದರ್ಶಕ ವಿತರಣಾ ಪ್ರಕ್ರಿಯೆ',
  'How FishPick Works': 'ಫಿಶ್‌ಪಿಕ್ ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
  'Verified Catch Logged': 'ಪರಿಶೀಲಿತ ಮೀನು ದಾಖಲು',
  'Mangalore boat owners record scale weight, catch location, and capture live eye, gill, and skin freshness photos.':
    'ಮಂಗಳೂರಿನ ದೋಣಿ ಮಾಲೀಕರು ತೂಕ, ಹಿಡಿದ ಸ್ಥಳವನ್ನು ದಾಖಲಿಸಿ, ಕಣ್ಣು, ಕಿವಿರು ಮತ್ತು ಚರ್ಮದ ನೇರ ತಾಜಾತನದ ಫೋಟೋಗಳನ್ನು ಸೆರೆಹಿಡಿಯುತ್ತಾರೆ.',
  'Slice & Pick in 3D': '3D ನಲ್ಲಿ ಕತ್ತರಿಸಿ ಆಯ್ಕೆ ಮಾಡಿ',
  'Rotate big fish 360°, animate horizontal cross-section steaks, inspect flesh and bone, and lock exact slices.':
    'ದೊಡ್ಡ ಮೀನನ್ನು 360° ತಿರುಗಿಸಿ, ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ಸ್ಟೇಕ್‌ಗಳನ್ನು ನೋಡಿ, ಮಾಂಸ ಮತ್ತು ಮುಳ್ಳನ್ನು ಪರಿಶೀಲಿಸಿ ನಿಖರವಾದ ತುಂಡುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ.',
  'Your fisherman cuts, cleans, weighs on a digital scale, and uploads packing proof displaying your order code.':
    'ನಿಮ್ಮ ಮೀನುಗಾರರು ಆರ್ಡರ್ ನಂತರವೇ ಮೀನು ಕತ್ತರಿಸಿ, ಸ್ವಚ್ಛಗೊಳಿಸಿ, ಡಿಜಿಟಲ್ ತೂಕದ ಯಂತ್ರದಲ್ಲಿ ತೂಗಿ ನಿಮ್ಮ ಆರ್ಡರ್ ಕೋಡ್ ಸಹಿತ ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ ಅಪ್‌ಲೋಡ್ ಮಾಡುತ್ತಾರೆ.',
  'Chilled Delivery & Proof': 'ಶೀತಲೀಕೃತ ವಿತರಣೆ ಮತ್ತು ಪುರಾವೆ',
  'Track pickup and delivery across Mangalore, confirm freshness at doorstep, or raise a 30-minute quality claim.':
    'ಮಂಗಳೂರಿನಾದ್ಯಂತ ಪಿಕಪ್ ಮತ್ತು ವಿತರಣೆಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ, ಮನೆ ಬಾಗಿಲಲ್ಲಿ ತಾಜಾತನ ದೃಢೀಕರಿಸಿ ಅಥವಾ 30 ನಿಮಿಷಗಳ ಒಳಗೆ ಗುಣಮಟ್ಟದ ದೂರು ಸಲ್ಲಿಸಿ.',

  // Homepage — Freshness & Fishermen
  'Freshness & Quality Transparency': 'ತಾಜಾತನ ಮತ್ತು ಗುಣಮಟ್ಟದ ಪಾರದರ್ಶಕತೆ',
  'Every Catch Graded & Visually Verified': 'ಪ್ರತಿ ಮೀನಿಗೂ ಶ್ರೇಣಿ ಮತ್ತು ದೃಶ್ಯ ಪರಿಶೀಲನೆ',
  'No mystery cold-storage trays. Every listing discloses its exact landing timestamp, catch wharf, Grade A/B/C freshness evaluation, and live eye, gill, skin, and belly inspection photos.':
    'ಯಾವುದೇ ಹಳೆಯ ಶೀತಲ ಸಂಗ್ರಹಣೆ ಇಲ್ಲ. ಪ್ರತಿ ಪಟ್ಟಿಯು ನಿಖರವಾದ ಹಿಡಿದ ಸಮಯ, ಬಂದರು, ದರ್ಜೆ A/B/C ತಾಜಾತನ ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಕಣ್ಣು, ಕಿವಿರು, ಚರ್ಮ ಹಾಗೂ ಹೊಟ್ಟೆಯ ನೇರ ಪರಿಶೀಲನಾ ಫೋಟೋಗಳನ್ನು ತೋರಿಸುತ್ತದೆ.',
  'Real-time atomic locking prevents two households from claiming the same 3D steak.':
    'ನೈಜ-ಸಮಯದ ಲಾಕಿಂಗ್ ವ್ಯವಸ್ಥೆಯು ಇಬ್ಬರು ಗ್ರಾಹಕರು ಒಂದೇ 3D ಸ್ಟೇಕ್ ತುಂಡನ್ನು ಆಯ್ಕೆ ಮಾಡುವುದನ್ನು ತಡೆಯುತ್ತದೆ.',
  'Calibrated piece weights reconciled against digital packing scale photos before dispatch.':
    'ರವಾನಿಸುವ ಮೊದಲು ಪ್ರತಿ ತುಂಡಿನ ಅಂದಾಜು ತೂಕವನ್ನು ಡಿಜಿಟಲ್ ಪ್ಯಾಕಿಂಗ್ ತೂಕದ ಫೋಟೋದೊಂದಿಗೆ ಹೊಂದಾಣಿಕೆ ಮಾಡಲಾಗುತ್ತದೆ.',
  'Honest AI disclosure: clearly labels when rule-based demo grading is active and makes no unsupported food-safety guarantees.':
    'ಪ್ರಾಮಾಣಿಕ AI ಮಾಹಿತಿ: ನಿಯಮ-ಆಧಾರಿತ ಡೆಮೊ ಗ್ರೇಡಿಂಗ್ ಚಾಲ್ತಿಯಲ್ಲಿದ್ದಾಗ ಸ್ಪಷ್ಟವಾಗಿ ಸೂಚಿಸುತ್ತದೆ ಮತ್ತು ಆಧಾರರಹಿತ ಆಹಾರ ಸುರಕ್ಷತಾ ಭರವಸೆಗಳನ್ನು ನೀಡುವುದಿಲ್ಲ.',
  'Built for Coastal Fishermen': 'ಕರಾವಳಿ ಮೀನುಗಾರರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
  'Fair Harbour Pricing & Direct Household Demand': 'ನ್ಯಾಯಯುತ ಬಂದರು ಬೆಲೆ ಮತ್ತು ನೇರ ಮನೆ ಬೇಡಿಕೆ',
  'Local boat owners at Bunder, Tannirbhavi, and Hoige Bazaar set their own per-kg rates and private minimum floor prices—splitting high-value 8–12 kg catches across multiple families without middleman auctions.':
    'ಬಂದರು, ತಣ್ಣೀರುಬಾವಿ ಮತ್ತು ಹೊಯ್ಗೆ ಬಜಾರ್‌ನ ಸ್ಥಳೀಯ ದೋಣಿ ಮಾಲೀಕರು ತಮ್ಮದೇ ಕೆಜಿ ದರ ಮತ್ತು ಕನಿಷ್ಠ ಬೆಲೆಯನ್ನು ನಿಗದಿಪಡಿಸುತ್ತಾರೆ—ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ 8–12 ಕೆಜಿ ದೊಡ್ಡ ಮೀನುಗಳನ್ನು ಹಲವು ಕುಟುಂಬಗಳೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಬಹುದು.',
  'Open Fisherman Dashboard': 'ಮೀನುಗಾರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',

  // Homepage — Testimonials & Footer
  'Verified Mangalore Households': 'ಪರಿಶೀಲಿತ ಮಂಗಳೂರು ಕುಟುಂಬಗಳು',
  'Customer Testimonials': 'ಗ್ರಾಹಕರ ಅಭಿಪ್ರಾಯಗಳು',
  'Picked center steaks #4 and #5 on the 3D Kingfish — arrived ice-cold from Bunder Harbour within 40 minutes!':
    '3D ಅಂಜಲ್ ಮೀನಿನ ಮಧ್ಯದ ಸ್ಟೇಕ್ #4 ಮತ್ತು #5 ಆಯ್ಕೆ ಮಾಡಿದೆವು — ಬಂದರು ಹಾರ್ಬರ್‌ನಿಂದ 40 ನಿಮಿಷಗಳಲ್ಲಿ ತಂಪಾಗಿ ಮನೆಗೆ ತಲುಪಿತು!',
  'Loved seeing the scale photo with our order slip before delivery. Zero middlemen and genuinely fresh Mangalore catch.':
    'ವಿತರಣೆಯ ಮೊದಲು ನಮ್ಮ ಆರ್ಡರ್ ಚೀಟಿಯೊಂದಿಗೆ ತೂಕದ ಫೋಟೋ ನೋಡಿದ್ದು ತುಂಬಾ ಇಷ್ಟವಾಯಿತು. ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದ ನಿಜವಾದ ತಾಜಾ ಮಂಗಳೂರು ಮೀನು.',
  '"Buy a Piece of the Catch – Fresh, Fair and Transparent." Starting in Mangalore and built for coastal Karnataka.':
    '"ತಾಜಾ, ನ್ಯಾಯಯುತ ಮತ್ತು ಪಾರದರ್ಶಕ ಮೀನು ಖರೀದಿ." ಮಂಗಳೂರಿನಲ್ಲಿ ಪ್ರಾರಂಭವಾಗಿ ಕರಾವಳಿ ಕರ್ನಾಟಕಕ್ಕಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
  '“Buy a Piece of the Catch – Fresh, Fair and Transparent.” Starting in Mangalore and built for coastal Karnataka.':
    '“ತಾಜಾ, ನ್ಯಾಯಯುತ ಮತ್ತು ಪಾರದರ್ಶಕ ಮೀನು ಖರೀದಿ.” ಮಂಗಳೂರಿನಲ್ಲಿ ಪ್ರಾರಂಭವಾಗಿ ಕರಾವಳಿ ಕರ್ನಾಟಕಕ್ಕಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
  'Explore': 'ಅನ್ವೇಷಿಸಿ',
  'Fish Marketplace': 'ಮೀನು ಮಾರುಕಟ್ಟೆ',
  '3D Kingfish Steak Cutter': '3D ಅಂಜಲ್ ಸ್ಟೇಕ್ ಕಟರ್',
  '3D Yellowfin Tuna Share': '3D ಹಳದಿ ರೆಕ್ಕೆ ಟ್ಯೂನಾ ಹಂಚಿಕೆ',
  'Shopping Cart & Checkout': 'ಶಾಪಿಂಗ್ ಕಾರ್ಟ್ ಮತ್ತು ಚೆಕ್‌ಔಟ್',
  'Dashboards': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳು',
  'Sign In / Demo Accounts': 'ಲಾಗಿನ್ / ಡೆಮೊ ಖಾತೆಗಳು',
  'Customer Dashboard': 'ಗ್ರಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  'Fisherman Dashboard': 'ಮೀನುಗಾರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  'Delivery Rider Portal': 'ವಿತರಣಾ ರೈಡರ್ ಪೋರ್ಟಲ್',
  'Mangalore Harbour Contact': 'ಮಂಗಳೂರು ಬಂದರು ಸಂಪರ್ಕ',
  'Old Port Bunder Wharf Road, Mangalore, Karnataka 575001':
    'ಹಳೆ ಬಂದರು ವಾರ್ಫ್ ರಸ್ತೆ, ಮಂಗಳೂರು, ಕರ್ನಾಟಕ 575001',

  // ListingCard
  '3D Cut & Inspect': '3D ಕತ್ತರಿಸಿ ಪರಿಶೀಲಿಸಿ',
  'Inspect 3D Fish': '3D ಮೀನು ಪರಿಶೀಲಿಸಿ',
  'available': 'ಲಭ್ಯವಿದೆ',
  'sections': 'ವಿಭಾಗಗಳು',

  // MarketplacePage
  'Mangalore Coastal Catch Marketplace': 'ಮಂಗಳೂರು ಕರಾವಳಿ ತಾಜಾ ಮೀನು ಮಾರುಕಟ್ಟೆ',
  'Explore Fresh Fish Listings': 'ತಾಜಾ ಮೀನು ಪಟ್ಟಿಗಳನ್ನು ಅನ್ವೇಷಿಸಿ',
  'Harbour distances calculated live from': 'ಬಂದರಿನ ದೂರವನ್ನು ನೇರವಾಗಿ ಲೆಕ್ಕಹಾಕಿದ ಸ್ಥಳ:',
  'Use Browser GPS': 'ಬ್ರೌಸರ್ GPS ಬಳಸಿ',
  'Search, Filter & Sort': 'ಹುಡುಕಿ, ಫಿಲ್ಟರ್ ಮತ್ತು ವಿಂಗಡಿಸಿ',
  'Reset Filters': 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ',
  'Search species, local name, wharf, fisherman...': 'ಮೀನಿನ ಜಾತಿ, ಸ್ಥಳೀಯ ಹೆಸರು, ಬಂದರು, ಮೀನುಗಾರರನ್ನು ಹುಡುಕಿ...',
  'All Species': 'ಎಲ್ಲಾ ಮೀನು ಜಾತಿಗಳು',
  'Kingfish (Surmai)': 'ಕಿಂಗ್‌ಫಿಶ್ (ಅಂಜಲ್ / ಸುರ್ಮೈ)',
  'Seer Fish (Vanjaram)': 'ಸೀರ್ ಮೀನು (ಅಂಜಲ್ / ನೆಯ್ಮೀನ್)',
  'Yellowfin Tuna': 'ಹಳದಿ ರೆಕ್ಕೆ ಟ್ಯೂನಾ (ಕೇರ)',
  'Coastal Rohu': 'ಕರಾವಳಿ ರೋಹು',
  'Silver Pomfret': 'ಬೆಳ್ಳಿ ಪಾಂಫ್ರೆಟ್ (ಮಾಂಜಿ)',
  'Indian Mackerel': 'ಭಾರತೀಯ ಬಂಗುಡೆ',
  'Oil Sardine': 'ತೈಲ ಬೂತಾಯಿ (ಸಾರ್ಡಿನ್)',
  'Lady Fish (Kane)': 'ಲೇಡಿ ಫಿಶ್ (ಕಾಣೆ)',
  'Wild Tiger Prawns': 'ಕಾಡು ಟೈಗರ್ ಸಿಗಡಿ (ಯೆಟ್ಟಿ)',
  'All Sizes': 'ಎಲ್ಲಾ ಗಾತ್ರಗಳು',
  'Big Fish (3D Cutting)': 'ದೊಡ್ಡ ಮೀನು (3D ಕತ್ತರಿಸುವಿಕೆ)',
  'Medium Fish': 'ಮಧ್ಯಮ ಮೀನು',
  'Small Fish': 'ಸಣ್ಣ ಮೀನು',
  'All Freshness Grades': 'ಎಲ್ಲಾ ತಾಜಾತನ ದರ್ಜೆಗಳು',
  'Grade A (Peak)': 'ದರ್ಜೆ A (ಅತ್ಯಂತ ತಾಜಾ)',
  'Grade B (Fresh)': 'ದರ್ಜೆ B (ತಾಜಾ)',
  'Grade C (Standard)': 'ದರ್ಜೆ C (ಸಾಮಾನ್ಯ)',
  'Nearest First': 'ಹತ್ತಿರದ್ದು ಮೊದಲು',
  'Price: Low to High': 'ಬೆಲೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು',
  'Most Recently Caught': 'ಇತ್ತೀಚೆಗೆ ಹಿಡಿದದ್ದು',
  'Highest Seller Rating': 'ಅತಿ ಹೆಚ್ಚು ಮಾರಾಟಗಾರ ರೇಟಿಂಗ್',
  'Search Radius': 'ಹುಡುಕಾಟದ ವ್ಯಾಪ್ತಿ',
  'Max Price / kg': 'ಗರಿಷ್ಠ ಬೆಲೆ / ಕೆಜಿ',
  'Cut Preference': 'ಕತ್ತರಿಸುವ ಆದ್ಯತೆ',
  'Any Cut Style': 'ಯಾವುದೇ ಕತ್ತರಿಸುವ ಶೈಲಿ',
  'Curry Cut (10 Steaks)': 'ಸಾರು ಕಟ್ (10 ಸ್ಟೇಕ್‌ಗಳು)',
  'Fry Cut (14 Slices)': 'ಫ್ರೈ ಕಟ್ (14 ತೆಳು ತುಂಡುಗಳು)',
  'Minimum Seller Rating': 'ಕನಿಷ್ಠ ಮಾರಾಟಗಾರ ರೇಟಿಂಗ್',
  'Any Rating': 'ಯಾವುದೇ ರೇಟಿಂಗ್',
  '4.0+ Stars': '4.0+ ನಕ್ಷತ್ರಗಳು',
  '4.5+ Stars': '4.5+ ನಕ್ಷತ್ರಗಳು',
  'Showing': 'ತೋರಿಸಲಾಗುತ್ತಿದೆ:',
  'active Mangalore catches': 'ಸಕ್ರಿಯ ಮಂಗಳೂರು ತಾಜಾ ಮೀನುಗಳು',
  'Live prices adjust automatically with catch age above seller floor':
    'ಮಾರಾಟಗಾರರ ಕನಿಷ್ಠ ಬೆಲೆಗಿಂತ ಮೇಲೆ ಮೀನು ಹಿಡಿದ ಸಮಯಕ್ಕೆ ಅನುಗುಣವಾಗಿ ನೇರ ಬೆಲೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತದೆ',
  'No fresh listings match these filters': 'ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಹೊಂದುವ ಯಾವುದೇ ತಾಜಾ ಮೀನುಗಳಿಲ್ಲ',
  'Try expanding the distance radius or resetting species and freshness filters.':
    'ದೂರದ ವ್ಯಾಪ್ತಿಯನ್ನು ಹೆಚ್ಚಿಸಲು ಅಥವಾ ಜಾತಿ ಮತ್ತು ತಾಜಾತನ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಮರುಹೊಂದಿಸಲು ಪ್ರಯತ್ನಿಸಿ.',
  'Show All Mangalore Catch': 'ಎಲ್ಲಾ ಮಂಗಳೂರು ಮೀನುಗಳನ್ನು ತೋರಿಸಿ',

  // Fish Species & Seeded Listings
  'Wild Indian Kingfish (Surmai)': 'ಕಾಡು ಭಾರತೀಯ ಕಿಂಗ್‌ಫಿಶ್ (ಅಂಜಲ್ / ಸುರ್ಮೈ)',
  'Indian Kingfish (Surmai)': 'ಭಾರತೀಯ ಕಿಂಗ್‌ಫಿಶ್ (ಅಂಜಲ್ / ಸುರ್ಮೈ)',
  'Mangalore Seer Fish (Vanjaram)': 'ಮಂಗಳೂರು ಸೀರ್ ಮೀನು (ಅಂಜಲ್ / ವಂಜರಂ)',
  'Yellowfin Tuna (Kera)': 'ಹಳದಿ ರೆಕ್ಕೆ ಟ್ಯೂನಾ (ಕೇರ)',
  'Mangalore Oil Sardines (Bhootai)': 'ಮಂಗಳೂರು ತೈಲ ಬೂತಾಯಿ (ಸಾರ್ಡಿನ್)',
  'Indian Mackerel (Bangude)': 'ಭಾರತೀಯ ಬಂಗುಡೆ (ಮ್ಯಾಕೆರೆಲ್)',
  'Silver Pomfret (Manji)': 'ಬೆಳ್ಳಿ ಪಾಂಫ್ರೆಟ್ (ಮಾಂಜಿ)',
  'Mangalore Lady Fish (Kane)': 'ಮಂಗಳೂರು ಕಾಣೆ ಮೀನು (ಲೇಡಿ ಫಿಶ್)',
  'Coastal Lady Fish': 'ಕರಾವಳಿ ಕಾಣೆ ಮೀನು',
  'Anjal / Surmai': 'ಅಂಜಲ್ / ಸುರ್ಮೈ',
  'Anjal / Neymeen': 'ಅಂಜಲ್ / ನೆಯ್ಮೀನ್',
  'Kera / Gedde': 'ಕೇರ / ಗೆದ್ದೆ',
  'Bhootai / Mathi': 'ಬೂತಾಯಿ / ಮತಿ',
  'Bangude / Ayala': 'ಬಂಗುಡೆ / ಅಯಲ',
  'Manji / Paplet': 'ಮಾಂಜಿ / ಪಾಪ್ಲೆಟ್',
  'Kane / Nogale': 'ಕಾಣೆ / ನೊಗಳೆ',
  'Yetti / Sungta': 'ಯೆಟ್ಟಿ / ಸುಂಗ್ಟ',
  'Line-caught morning 8 kg Mangalore Anjal (Kingfish). Pick your exact horizontal cross-section darne steaks in 3D — cut and cleaned strictly after your order arrives.':
    'ಬೆಳಿಗ್ಗೆ ಗಾಳದಲ್ಲಿ ಹಿಡಿದ 8 ಕೆಜಿ ಮಂಗಳೂರು ಅಂಜಲ್ (ಕಿಂಗ್‌ಫಿಶ್). 3D ನಲ್ಲಿ ನಿಮ್ಮ ನಿಖರವಾದ ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ಸ್ಟೇಕ್ ತುಂಡುಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ — ನಿಮ್ಮ ಆರ್ಡರ್ ಬಂದ ನಂತರವೇ ಕತ್ತರಿಸಿ ಸ್ವಚ್ಛಗೊಳಿಸಲಾಗುತ್ತದೆ.',
  'Prime 6 kg Vanjaram / Seer Fish ideal for crispy Mangalore Rava Tawa Fry or Mangalorean Curry. Choose thin fry slices or thick curry darne steaks directly on the 3D fish.':
    'ಗರಿಗರಿಯಾದ ಮಂಗಳೂರು ರವಾ ತವಾ ಫ್ರೈ ಅಥವಾ ಮಂಗಳೂರು ಮೀನು ಸಾರಿಗೆ ಸೂಕ್ತವಾದ 6 ಕೆಜಿ ಉತ್ತಮ ವಂಜರಂ / ಅಂಜಲ್ ಮೀನು. 3D ಮೀನಿನ ಮೇಲೆ ನೇರವಾಗಿ ತೆಳು ಫ್ರೈ ತುಂಡುಗಳು ಅಥವಾ ದಪ್ಪ ಸಾರು ಸ್ಟೇಕ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
  'Whole 12 kg hook-caught Yellowfin Tuna with rich ruby-red meaty loins. Share this giant catch with Mangalore neighbours by claiming only the exact 3D steaks you need.':
    'ರುಚಿಕರವಾದ ಕೆಂಪು ಮಾಂಸದ 12 ಕೆಜಿ ಗಾಳದಲ್ಲಿ ಹಿಡಿದ ಹಳದಿ ರೆಕ್ಕೆ ಟ್ಯೂನಾ. ನಿಮಗೆ ಬೇಕಾದ ನಿಖರವಾದ 3D ಸ್ಟೇಕ್‌ಗಳನ್ನು ಮಾತ್ರ ಆಯ್ಕೆ ಮಾಡಿ ಈ ದೊಡ್ಡ ಮೀನನ್ನು ಮಂಗಳೂರಿನ ನೆರೆಹೊರೆಯವರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.',
  'Authentic silver-bellied Mangalore Bhootai (Oil Sardines) packed fresh on crushed ice. Order 500g, 1kg, 2kg or custom weight, whole or cleaned.':
    'ಪುಡಿ ಮಂಜುಗಡ್ಡೆಯಲ್ಲಿ ತಾಜಾವಾಗಿ ಪ್ಯಾಕ್ ಮಾಡಿದ ಅಸಲಿ ಬೆಳ್ಳಿ ಹೊಟ್ಟೆಯ ಮಂಗಳೂರು ಬೂತಾಯಿ. 500 ಗ್ರಾಂ, 1 ಕೆಜಿ, 2 ಕೆಜಿ ಅಥವಾ ನಿಮಗೆ ಬೇಕಾದ ತೂಕದಲ್ಲಿ ಪೂರ್ಣವಾಗಿ ಅಥವಾ ಸ್ವಚ್ಛಗೊಳಿಸಿ ಆರ್ಡರ್ ಮಾಡಿ.',
  'Plump, glossy Mangalore Bangude perfect for Pulimunchi curry or stuffed Tawa masala fry. Cleaned to order right before rider pickup.':
    'ಪುಳಿಮುಂಚಿ ಸಾರು ಅಥವಾ ಮಸಾಲಾ ತವಾ ಫ್ರೈಗೆ ಅತ್ಯುತ್ತಮವಾದ ದಪ್ಪ, ಹೊಳೆಯುವ ಮಂಗಳೂರು ಬಂಗುಡೆ. ರೈಡರ್ ಪಿಕಪ್‌ಗೆ ಮುನ್ನವೇ ಆರ್ಡರ್ ಪ್ರಕಾರ ಸ್ವಚ್ಛಗೊಳಿಸಲಾಗುತ್ತದೆ.',
  'Delicate diamond-shaped Silver Pomfret prized across coastal Karnataka. Available whole-cleaned for tandoor/rava fry or sliced for curry.':
    'ಕರಾವಳಿ ಕರ್ನಾಟಕದಾದ್ಯಂತ ಪ್ರಸಿದ್ಧವಾದ ಮೃದುವಾದ ಬೆಳ್ಳಿ ಪಾಂಫ್ರೆಟ್ (ಮಾಂಜಿ). ತಂದೂರ್/ರವಾ ಫ್ರೈಗಾಗಿ ಪೂರ್ಣ ಸ್ವಚ್ಛಗೊಳಿಸಿ ಅಥವಾ ಸಾರಿಗಾಗಿ ಕತ್ತರಿಸಿ ಲಭ್ಯವಿದೆ.',
  'Prized coastal Mangalore Kane (Lady Fish) famous for crisp rava fry. Inspect and slice individual cross-sections in 3D or order by weight.':
    'ಗರಿಗರಿಯಾದ ರವಾ ಫ್ರೈಗೆ ಹೆಸರುವಾಸಿಯಾದ ಮಂಗಳೂರಿನ ಪ್ರಸಿದ್ಧ ಕಾಣೆ ಮೀನು. 3D ನಲ್ಲಿ ಪ್ರತ್ಯೇಕ ತುಂಡುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ತೂಕದ ಪ್ರಕಾರ ಆರ್ಡರ್ ಮಾಡಿ.',

  // Freshness Assessments
  'Simulated Demo AI Check: Crystal-clear convex eye, deep crimson gills, tight metallic silver scales, and firm elastic belly captured 1.5 hours post-landing.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಸ್ಫಟಿಕದಂತಹ ಸ್ಪಷ್ಟ ಕಣ್ಣು, ಗಾಢ ಕೆಂಪು ಕಿವಿರುಗಳು, ಬಿಗಿಯಾದ ಬೆಳ್ಳಿ ಪೊರೆಗಳು ಮತ್ತು ದೃಢವಾದ ಹೊಟ್ಟೆ (ಹಿಡಿದ 1.5 ಗಂಟೆಗಳ ನಂತರ ಸೆರೆಹಿಡಿಯಲಾಗಿದೆ).',
  'Simulated Demo AI Check: Bright glossy skin, clean translucent eye lens, and pristine gill filaments verified via live harbour capture.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಹೊಳೆಯುವ ಚರ್ಮ, ಸ್ಪಷ್ಟ ಪಾರದರ್ಶಕ ಕಣ್ಣು ಮತ್ತು ತಾಜಾ ಕಿವಿರುಗಳು ಬಂದರು ನೇರ ಕ್ಯಾಮೆರಾದಲ್ಲಿ ದೃಢಪಟ್ಟಿವೆ.',
  'Simulated Demo AI Check: Rich iridescent cobalt dorsal sheen, intact golden finlets, and firm chilled core temperature.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಹೊಳೆಯುವ ನೀಲಿ ಬೆನ್ನು, ಸುರಕ್ಷಿತ ಚಿನ್ನದ ರೆಕ್ಕೆಗಳು ಮತ್ತು ದೃಢವಾದ ತಂಪಾದ ಮಾಂಸದ ತಾಪಮಾನ.',
  'Simulated Demo AI Check: Shimmering blue-green oil-rich backs, unbroken silver scales, and firm bellies from early morning haul.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಬೆಳಗಿನ ಜಾವದ ಮೀನುಗಾರಿಕೆಯ ಹೊಳೆಯುವ ನೀಲಿ-ಹಸಿರು ತೈಲಯುಕ್ತ ಬೆನ್ನು, ಮುರಿಯದ ಬೆಳ್ಳಿ ಪೊರೆಗಳು ಮತ್ತು ದೃಢ ಹೊಟ್ಟೆ.',
  'Simulated Demo AI Check: Crisp dark dorsal striping, bright red gills, and taut glossy skin verified at landing.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಸ್ಪಷ್ಟ ಗಾಢ ಬೆನ್ನಿನ ಪಟ್ಟೆಗಳು, ಪ್ರಕಾಶಮಾನವಾದ ಕೆಂಪು ಕಿವಿರುಗಳು ಮತ್ತು ಬಿಗಿಯಾದ ಹೊಳೆಯುವ ಚರ್ಮ ದೃಢಪಟ್ಟಿದೆ.',
  'Simulated Demo AI Check: Clean pearlescent silver skin and mild catch age (3.4h) qualify as Grade B with automatic freshness-adjusted pricing.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಸ್ವಚ್ಛ ಮುತ್ತಿನ ಬೆಳ್ಳಿ ಚರ್ಮ ಮತ್ತು 3.4 ಗಂಟೆಗಳ ಹಿಡಿದ ಅವಧಿಯಿಂದಾಗಿ ಸ್ವಯಂಚಾಲಿತ ಬೆಲೆ ಹೊಂದಾಣಿಕೆಯೊಂದಿಗೆ ದರ್ಜೆ B ಎಂದು ವರ್ಗೀಕರಿಸಲಾಗಿದೆ.',
  'Simulated Demo AI Check: Translucent pearlescent cream-silver body, crystal clear eyes, and crisp coastal sweetness verified at Panambur landing.':
    'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೆಮೊ AI ಪರಿಶೀಲನೆ: ಪಾರದರ್ಶಕ ಬೆಳ್ಳಿ ದೇಹ, ಸ್ಫಟಿಕ ಸ್ಪಷ್ಟ ಕಣ್ಣುಗಳು ಮತ್ತು ಪಣಂಬೂರು ಬಂದರಿನಲ್ಲಿ ದೃಢಪಟ್ಟ ಕರಾವಳಿ ತಾಜಾತನ.',

  // Fish Detail & 3D Studio
  'Back to Mangalore Catch': 'ಮಂಗಳೂರು ಮೀನುಗಳಿಗೆ ಹಿಂತಿರುಗಿ',
  'Back to Marketplace': 'ಮಾರುಕಟ್ಟೆಗೆ ಹಿಂತಿರುಗಿ',
  'Listing Not Available': 'ಮೀನು ಪಟ್ಟಿ ಲಭ್ಯವಿಲ್ಲ',
  'This fish listing could not be found.': 'ಈ ಮೀನು ಪಟ್ಟಿಯನ್ನು ಕಂಡುಹಿಡಿಯಲಾಗಲಿಲ್ಲ.',
  'Freshness window:': 'ತಾಜಾತನದ ಅವಧಿ:',
  'left': 'ಬಾಕಿ ಇದೆ',
  'Save fisherman': 'ಮೀನುಗಾರರನ್ನು ಉಳಿಸಿ',
  'Cut Style': 'ಕತ್ತರಿಸುವ ಶೈಲಿ',
  'Fry Cut (14 Thin Slices)': 'ಫ್ರೈ ಕಟ್ (14 ತೆಳು ತುಂಡುಗಳು)',
  'Boneless Fillet (6 Cuts)': 'ಮುಳ್ಳಿಲ್ಲದ ಫಿಲೆಟ್ (6 ತುಂಡುಗಳು)',
  'Selected Steak Summary': 'ಆಯ್ಕೆಮಾಡಿದ ಸ್ಟೇಕ್ ಸಾರಾಂಶ',
  'Selected Sections:': 'ಆಯ್ಕೆಮಾಡಿದ ವಿಭಾಗಗಳು:',
  'None yet': 'ಇನ್ನೂ ಯಾವುದೂ ಇಲ್ಲ',
  'Select All Open': 'ಲಭ್ಯವಿರುವ ಎಲ್ಲವನ್ನೂ ಆಯ್ಕೆ ಮಾಡಿ',
  'Clear Selection': 'ಆಯ್ಕೆ ತೆರವುಗೊಳಿಸಿ',
  'Cleaning & Preparation': 'ಸ್ವಚ್ಛಗೊಳಿಸುವಿಕೆ ಮತ್ತು ಸಿದ್ಧತೆ',
  'Descaled, Gutted & Curry Steaks': 'ಪೊರೆ ತೆಗೆದು, ಸ್ವಚ್ಛಗೊಳಿಸಿದ ಸಾರು ಸ್ಟೇಕ್‌ಗಳು',
  'Descaled, Gutted & Tawa Fry Cuts': 'ಪೊರೆ ತೆಗೆದು, ಸ್ವಚ್ಛಗೊಳಿಸಿದ ತವಾ ಫ್ರೈ ತುಂಡುಗಳು',
  'Skin-on Boneless Fillet': 'ಚರ್ಮ ಸಹಿತ ಮುಳ್ಳಿಲ್ಲದ ಫಿಲೆಟ್',
  'Cleaned & Gutted Only': 'ಸ್ವಚ್ಛಗೊಳಿಸಿ ಮತ್ತು ಒಳಭಾಗ ತೆಗೆದದ್ದು ಮಾತ್ರ',
  'Total Selected Weight': 'ಆಯ್ಕೆಮಾಡಿದ ಒಟ್ಟು ತೂಕ',
  'Total Price': 'ಒಟ್ಟು ಬೆಲೆ',
  'Locking Steaks...': 'ಸ್ಟೇಕ್‌ಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತಿದೆ...',
  'Add Selected Steaks to Cart': 'ಆಯ್ಕೆಮಾಡಿದ ಸ್ಟೇಕ್‌ಗಳನ್ನು ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
  'Or Order Whole Batch by Weight': 'ಅಥವಾ ತೂಕದ ಪ್ರಕಾರ ಪೂರ್ಣ ಆರ್ಡರ್ ಮಾಡಿ',
  'Test GLB': 'GLB ಪರೀಕ್ಷಿಸಿ',
  '2D Map': '2D ನಕ್ಷೆ',
  '3D View': '3D ನೋಟ',
  'Fullscreen': 'ಪೂರ್ಣ ಪರದೆ',
  'Use Species 3D Steaks': 'ಜಾತಿಯ 3D ಸ್ಟೇಕ್‌ಗಳನ್ನು ಬಳಸಿ',
  'Loading species-specific 3D fish cutting studio...': 'ಜಾತಿ-ನಿರ್ದಿಷ್ಟ 3D ಮೀನು ಕತ್ತರಿಸುವ ಸ್ಟುಡಿಯೋ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
  'Click Start Cutting to separate sections, then click any steak on the 3D fish to inspect it up close.':
    'ವಿಭಾಗಗಳನ್ನು ಬೇರ್ಪಡಿಸಲು ಕತ್ತರಿಸುವಿಕೆ ಪ್ರಾರಂಭಿಸಿ ಕ್ಲಿಕ್ ಮಾಡಿ, ನಂತರ ಹತ್ತಿರದಿಂದ ಪರಿಶೀಲಿಸಲು 3D ಮೀನಿನ ಯಾವುದೇ ಸ್ಟೇಕ್ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
  'Drag to inspect 360°, pinch/scroll to zoom, or use the 8 inspection camera angles below.':
    '360° ಪರಿಶೀಲಿಸಲು ಎಳೆಯಿರಿ, ಜೂಮ್ ಮಾಡಲು ಸ್ಕ್ರಾಲ್ ಮಾಡಿ ಅಥವಾ ಕೆಳಗಿನ 8 ಪರಿಶೀಲನಾ ಕ್ಯಾಮೆರಾ ಕೋನಗಳನ್ನು ಬಳಸಿ.',
  'Whole Fish View': 'ಸಂಪೂರ್ಣ ಮೀನಿನ ನೋಟ',
  'Start Cutting': 'ಕತ್ತರಿಸುವಿಕೆ ಪ್ರಾರಂಭಿಸಿ',
  'Exploded View': 'ವಿಭಜಿತ ನೋಟ',
  'Reassemble Fish': 'ಮೀನನ್ನು ಮರುಜೋಡಿಸಿ',
  'Slice Gap': 'ತುಂಡು ಅಂತರ',
  'Camera Angle:': 'ಕ್ಯಾಮೆರಾ ಕೋನ:',
  'Front': 'ಮುಂಭಾಗ',
  'Back': 'ಹಿಂಭಾಗ',
  'Left': 'ಎಡಭಾಗ',
  'Right': 'ಬಲಭಾಗ',
  'Top': 'ಮೇಲ್ಭಾಗ',
  'Bottom': 'ಕೆಳಭಾಗ',
  'Reset View': 'ನೋಟ ಮರುಹೊಂದಿಸಿ',
  'Reset': 'ಮರುಹೊಂದಿಸಿ',
  'Complete Fish': 'ಸಂಪೂರ್ಣ ಮೀನು',
  'Zoom in': 'ಹತ್ತಿರಗೊಳಿಸಿ',
  'Zoom out': 'ದೂರಗೊಳಿಸಿ',
  'Exposed anterior cut face': 'ಮುಂಭಾಗದ ಕತ್ತರಿಸಿದ ಮೇಲ್ಮೈ',
  'Opposite cut face': 'ಹಿಂಭಾಗದ ಕತ್ತರಿಸಿದ ಮೇಲ್ಮೈ',
  'Left flank skin & thickness': 'ಎಡಭಾಗದ ಚರ್ಮ ಮತ್ತು ದಪ್ಪ',
  'Right flank skin & thickness': 'ಬಲಭಾಗದ ಚರ್ಮ ಮತ್ತು ದಪ್ಪ',
  'Dorsal ridge': 'ಬೆನ್ನಿನ ಮೇಲ್ಭಾಗ',
  'Ventral underside': 'ಹೊಟ್ಟೆಯ ಕೆಳಭಾಗ',
  'Smooth turntable rotation': 'ನಯವಾದ 360° ಸುತ್ತುವಿಕೆ',
  'Default 3/4 inspection angle': 'ಡೀಫಾಲ್ಟ್ 3/4 ಪರಿಶೀಲನಾ ಕೋನ',
  'Click to inspect 3D': '3D ನಲ್ಲಿ ಪರಿಶೀಲಿಸಲು ಕ್ಲಿಕ್ ಮಾಡಿ',

  // SteakDetailsPanel
  'Individual Steak Inspector': 'ವೈಯಕ್ತಿಕ ಸ್ಟೇಕ್ ಪರಿಶೀಲಕ',
  'Click Any Steak Section': 'ಯಾವುದೇ ಸ್ಟೇಕ್ ವಿಭಾಗವನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ',
  'Click any cross-sectional slice on the 3D fish or the bottom strip to isolate it in enlarged 3D, inspect front/back cut faces, and review calibrated weight, thickness, and price.':
    'ದೊಡ್ಡ 3D ನಲ್ಲಿ ಪ್ರತ್ಯೇಕವಾಗಿ ನೋಡಲು, ಮುಂಭಾಗ/ಹಿಂಭಾಗದ ಕತ್ತರಿಸಿದ ಮೇಲ್ಮೈಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಮತ್ತು ತೂಕ, ದಪ್ಪ ಹಾಗೂ ಬೆಲೆಯನ್ನು ನೋಡಲು 3D ಮೀನಿನ ಅಥವಾ ಕೆಳಗಿನ ಪಟ್ಟಿಯ ಯಾವುದೇ ತುಂಡನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ.',
  'Isolated 3D Inspection': 'ಪ್ರತ್ಯೇಕ 3D ಪರಿಶೀಲನೆ',
  'Featured Section Preview': 'ಪ್ರಮುಖ ವಿಭಾಗದ ಮುನ್ನೋಟ',
  'Sold': 'ಮಾರಾಟವಾಗಿದೆ',
  'Reserved by Another Buyer': 'ಬೇರೊಬ್ಬ ಖರೀದಿದಾರರಿಂದ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'Reserved in Your Cart': 'ನಿಮ್ಮ ಕಾರ್ಟ್‌ನಲ್ಲಿ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'Available Now': 'ಈಗ ಲಭ್ಯವಿದೆ',
  'Species': 'ಮೀನಿನ ಜಾತಿ',
  'Local Name': 'ಸ್ಥಳೀಯ ಹೆಸರು',
  'Freshness': 'ತಾಜಾತನ',
  'Approx. Weight': 'ಅಂದಾಜು ತೂಕ',
  'Thickness': 'ದಪ್ಪ',
  'Cut Multiplier': 'ಕಟ್ ಗುಣಕ',
  'Select This Steak': 'ಈ ಸ್ಟೇಕ್ ಆಯ್ಕೆ ಮಾಡಿ',
  'Reserving Steak...': 'ಸ್ಟೇಕ್ ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತಿದೆ...',
  'Inspect Previous': 'ಹಿಂದಿನದು ಪರಿಶೀಲಿಸಿ',
  'Inspect Next': 'ಮುಂದಿನದು ಪರಿಶೀಲಿಸಿ',
  'Return to Complete Fish': 'ಸಂಪೂರ್ಣ ಮೀನಿಗೆ ಹಿಂತಿರುಗಿ',

  // FishSectionSelector & Zone Names
  'Click any section to inspect in enlarged 3D, or toggle the checkmark to select multiple steaks.':
    'ದೊಡ್ಡ 3D ನಲ್ಲಿ ಪರಿಶೀಲಿಸಲು ಯಾವುದೇ ವಿಭಾಗವನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ, ಅಥವಾ ಹಲವು ಸ್ಟೇಕ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಲು ಗುರುತು ಬಟನ್ ಒತ್ತಿ.',
  'Teal Border: Inspecting / Selected': 'ನೀಲಿ-ಹಸಿರು ಅಂಚು: ಪರಿಶೀಲನೆ / ಆಯ್ಕೆ',
  'Muted: Sold / Reserved': 'ಮಸುಕಾದದ್ದು: ಮಾರಾಟ / ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'Inspecting 3D': '3D ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ',
  'Inspect 3D': '3D ಪರಿಶೀಲಿಸಿ',
  'Head & Collar Cut': 'ತಲೆ ಮತ್ತು ಕಾಲರ್ ಕಟ್',
  'Collar Pectoral Steak': 'ಕಾಲರ್ ಭುಜದ ಸ್ಟೇಕ್',
  'Upper Shoulder Steak': 'ಮೇಲ್ಭಾಗದ ಭುಜದ ಸ್ಟೇಕ್',
  'Prime Fore-Loin Steak': 'ಉತ್ತಮ ಮುಂಭಾಗದ ಲೋಯಿನ್ ಸ್ಟೇಕ್',
  'Center Prime Loin Steak': 'ಮಧ್ಯಭಾಗದ ಶ್ರೇಷ್ಠ ಲೋಯಿನ್ ಸ್ಟೇಕ್',
  'Mid-Back Loin Steak': 'ಮಧ್ಯ-ಹಿಂಭಾಗದ ಲೋಯಿನ್ ಸ್ಟೇಕ್',
  'Lower Loin Steak': 'ಕೆಳಭಾಗದ ಲೋಯಿನ್ ಸ್ಟೇಕ್',
  'Posterior Oval Steak': 'ಹಿಂಭಾಗದ ಅಂಡಾಕಾರದ ಸ್ಟೇಕ್',
  'Tail Medallion Steak': 'ಬಾಲದ ಮೆಡಾಲಿಯನ್ ಸ್ಟೇಕ್',
  'Tail Peduncle & Fin Cut': 'ಬಾಲದ ತುದಿ ಮತ್ತು ರೆಕ್ಕೆ ಕಟ್',
  'Head Cut (Curry Bonus)': 'ತಲೆ ಕಟ್ (ಸಾರಿಗೆ ವಿಶೇಷ)',
  'Head & Spine Soup Frame': 'ತಲೆ ಮತ್ತು ಬೆನ್ನುಮೂಳೆ ಸೂಪ್ ಭಾಗ',
  'Left Upper Boneless Loin': 'ಎಡ ಮೇಲ್ಭಾಗದ ಮುಳ್ಳಿಲ್ಲದ ಲೋಯಿನ್',
  'Right Upper Boneless Loin': 'ಬಲ ಮೇಲ್ಭಾಗದ ಮುಳ್ಳಿಲ್ಲದ ಲೋಯಿನ್',
  'Left Tail Boneless Fillet': 'ಎಡ ಬಾಲದ ಮುಳ್ಳಿಲ್ಲದ ಫಿಲೆಟ್',
  'Right Tail Boneless Fillet': 'ಬಲ ಬಾಲದ ಮುಳ್ಳಿಲ್ಲದ ಫಿಲೆಟ್',
  'Tail Fin Section': 'ಬಾಲದ ರೆಕ್ಕೆ ವಿಭಾಗ',
  'Tail Fin Cut': 'ಬಾಲದ ರೆಕ್ಕೆ ಕಟ್',

  // Fish Detail — Sharing, Negotiation & Evidence
  'Real-Time Multi-Buyer Catch Sharing': 'ನೈಜ-ಸಮಯದ ಬಹು-ಖರೀದಿದಾರ ಮೀನು ಹಂಚಿಕೆ',
  'Scale Weight:': 'ತೂಕದ ಯಂತ್ರದ ತೂಕ:',
  'Households Sharing This Catch:': 'ಈ ಮೀನನ್ನು ಹಂಚಿಕೊಳ್ಳುತ್ತಿರುವ ಕುಟುಂಬಗಳು:',
  'Negotiate Price per kg': 'ಪ್ರತಿ ಕೆಜಿ ಬೆಲೆ ಚೌಕಾಸಿ ಮಾಡಿ',
  'Open': 'ತೆರೆಯಿರಿ',
  'Hide': 'ಮರೆಮಾಡಿ',
  "Submit a fair offer per kg. The negotiation assistant evaluates your offer against listed price, freshness age, and the fisherman's private minimum floor price.":
    'ಪ್ರತಿ ಕೆಜಿಗೆ ನ್ಯಾಯಯುತ ದರವನ್ನು ಸೂಚಿಸಿ. ಚೌಕಾಸಿ ಸಹಾಯಕವು ನಿಮ್ಮ ದರವನ್ನು ಪಟ್ಟಿ ಬೆಲೆ, ತಾಜಾತನದ ಅವಧಿ ಮತ್ತು ಮೀನುಗಾರರ ಕನಿಷ್ಠ ಬೆಲೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸುತ್ತದೆ.',
  'Offer ₹/kg': 'ದರ ಸೂಚಿಸಿ ₹/ಕೆಜಿ',
  'Send Offer': 'ದರ ಕಳುಹಿಸಿ',
  'Gemini AI': 'ಜೆಮಿನಿ AI',
  'Rule-Based Demo': 'ನಿಯಮ-ಆಧಾರಿತ ಡೆಮೊ',
  'Freshness Evidence & Visual Inspection': 'ತಾಜಾತನದ ಪುರಾವೆ ಮತ್ತು ದೃಶ್ಯ ಪರಿಶೀಲನೆ',
  'AI Vision Evaluated': 'AI ದೃಷ್ಟಿ ಮೌಲ್ಯಮಾಪನ',
  'Manual / Rule-Based Demo Assessment': 'ಹಸ್ತಚಾಲಿತ / ನಿಯಮ-ಆಧಾರಿತ ಡೆಮೊ ಮೌಲ್ಯಮಾಪನ',
  'Visual freshness grades are indicative estimates based on submitted photos and catch time, not a laboratory or regulatory food-safety certification.':
    'ದೃಶ್ಯ ತಾಜಾತನದ ದರ್ಜೆಗಳು ಸಲ್ಲಿಸಿದ ಫೋಟೋಗಳು ಮತ್ತು ಹಿಡಿದ ಸಮಯದ ಆಧಾರದ ಅಂದಾಜುಗಳಾಗಿವೆ, ಇವು ಪ್ರಯೋಗಾಲಯ ಅಥವಾ ಆಹಾರ-ಸುರಕ್ಷತಾ ಪ್ರಮಾಣಪತ್ರವಲ್ಲ.',
  'eye': 'ಕಣ್ಣು',
  'gills': 'ಕಿವಿರು',
  'skin': 'ಚರ್ಮ',
  'belly': 'ಹೊಟ್ಟೆ',
  'live video': 'ನೇರ ವಿಡಿಯೋ',
  'slice': 'ತುಂಡು',

  // AuthPage
  'Sign In to FISHPICK': 'ಫಿಶ್‌ಪಿಕ್‌ಗೆ ಲಾಗಿನ್ ಆಗಿ',
  'Create Your FISHPICK Account': 'ನಿಮ್ಮ ಫಿಶ್‌ಪಿಕ್ ಖಾತೆ ರಚಿಸಿ',
  'Role-based access for Mangalore Customers, Fishermen, Riders & Admins':
    'ಮಂಗಳೂರು ಗ್ರಾಹಕರು, ಮೀನುಗಾರರು, ರೈಡರ್‌ಗಳು ಮತ್ತು ಆಡಳಿತಗಾರರಿಗೆ ಪಾತ್ರ-ಆಧಾರಿತ ಪ್ರವೇಶ',
  'Register': 'ನೋಂದಣಿ',
  'Email Address': 'ಇಮೇಲ್ ವಿಳಾಸ',
  'Password': 'ಪಾಸ್‌ವರ್ಡ್',
  'Signing in...': 'ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ...',
  'Fisherman': 'ಮೀನುಗಾರ',
  'buyer': 'ಖರೀದಿದಾರ',
  'seller': 'ಮಾರಾಟಗಾರ',
  'rider': 'ರೈಡರ್',
  'admin': 'ಆಡಳಿತಗಾರ',
  'Full Name': 'ಪೂರ್ಣ ಹೆಸರು',
  'e.g. Kavya Shenoy': 'ಉದಾ. ಕಾವ್ಯಾ ಶೆಣೈ',
  'Phone': 'ದೂರವಾಣಿ',
  'Email': 'ಇಮೇಲ್',
  'Password (6+ chars)': 'ಪಾಸ್‌ವರ್ಡ್ (6+ ಅಕ್ಷರಗಳು)',
  'Fisherman / Boat Details': 'ಮೀನುಗಾರ / ದೋಣಿ ವಿವರಗಳು',
  'Boat or Stall Name (e.g. Bunder Fresh Catch)': 'ದೋಣಿ ಅಥವಾ ಅಂಗಡಿ ಹೆಸರು (ಉದಾ. ಬಂದರು ತಾಜಾ ಮೀನು)',
  'Landing Jetty / Stall Address': 'ಬಂದರು ಜೆಟ್ಟಿ / ಅಂಗಡಿ ವಿಳಾಸ',
  'Boat registration, fishing zone, morning landing time...':
    'ದೋಣಿ ನೋಂದಣಿ, ಮೀನುಗಾರಿಕೆ ವಲಯ, ಬೆಳಗಿನ ಬಂದರು ಸಮಯ...',
  'Creating Account...': 'ಖಾತೆ ರಚಿಸಲಾಗುತ್ತಿದೆ...',
  'Seeded Mangalore Demo Accounts': 'ಪೂರ್ವ-ಸಿದ್ಧ ಮಂಗಳೂರು ಡೆಮೊ ಖಾತೆಗಳು',
  'One-Click Role Testing': 'ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಪಾತ್ರ ಪರೀಕ್ಷೆ',
  'Test the full end-to-end marketplace across Customer, Verified Fisherman, Rider, and Admin workflows. Default demo password:':
    'ಗ್ರಾಹಕ, ಪರಿಶೀಲಿತ ಮೀನುಗಾರ, ರೈಡರ್ ಮತ್ತು ಆಡಳಿತಗಾರ ಕಾರ್ಯವಿಧಾನಗಳಲ್ಲಿ ಸಂಪೂರ್ಣ ಮಾರುಕಟ್ಟೆಯನ್ನು ಪರೀಕ್ಷಿಸಿ. ಡೀಫಾಲ್ಟ್ ಡೆಮೊ ಪಾಸ್‌ವರ್ಡ್:',

  // Cart & Checkout
  'Order Confirmed · Webhook-Verified Test-Mode Payment Held':
    'ಆರ್ಡರ್ ದೃಢಪಟ್ಟಿದೆ · ವೆಬ್‌ಹುಕ್-ಪರಿಶೀಲಿತ ಪರೀಕ್ಷಾ ಪಾವತಿ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'Thank You for Your Fresh Catch Order': 'ನಿಮ್ಮ ತಾಜಾ ಮೀನು ಆರ್ಡರ್‌ಗೆ ಧನ್ಯವಾದಗಳು',
  'Order Placed · Pending': 'ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ · ಬಾಕಿ ಇದೆ',
  'Fisherman:': 'ಮೀನುಗಾರ:',
  'Payment State:': 'ಪಾವತಿ ಸ್ಥಿತಿ:',
  'Selected:': 'ಆಯ್ಕೆಮಾಡಿದ್ದು:',
  'Verified by server-side HMAC-SHA256 payment webhook':
    'ಸರ್ವರ್-ಬದಿಯ HMAC-SHA256 ಪಾವತಿ ವೆಬ್‌ಹುಕ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
  'Sent live to your fisherman. Track real-time acceptance, cutting, weighing, and delivery for':
    'ನಿಮ್ಮ ಮೀನುಗಾರರಿಗೆ ನೇರವಾಗಿ ಕಳುಹಿಸಲಾಗಿದೆ. ನೈಜ-ಸಮಯದ ಸ್ವೀಕಾರ, ಕತ್ತರಿಸುವಿಕೆ, ತೂಕ ಮತ್ತು ವಿತರಣೆಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ:',
  'Track Order Live': 'ಆರ್ಡರ್ ನೇರ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
  'Continue Browsing': 'ಬ್ರೌಸಿಂಗ್ ಮುಂದುವರಿಸಿ',
  'Sign In to View Your Cart & Checkout': 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಮತ್ತು ಚೆಕ್‌ಔಟ್ ನೋಡಲು ಲಾಗಿನ್ ಆಗಿ',
  'Your reserved 3D fish steaks and fresh catch cart are saved securely to your FISHPICK account.':
    'ನಿಮ್ಮ ಕಾಯ್ದಿರಿಸಿದ 3D ಮೀನು ಸ್ಟೇಕ್‌ಗಳು ಮತ್ತು ತಾಜಾ ಮೀನು ಕಾರ್ಟ್ ನಿಮ್ಮ ಫಿಶ್‌ಪಿಕ್ ಖಾತೆಯಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲ್ಪಟ್ಟಿವೆ.',
  'Sign In or Use Demo Buyer Account': 'ಲಾಗಿನ್ ಆಗಿ ಅಥವಾ ಡೆಮೊ ಖರೀದಿದಾರ ಖಾತೆ ಬಳಸಿ',
  'Reserved Fresh Catch & Checkout': 'ಕಾಯ್ದಿರಿಸಿದ ತಾಜಾ ಮೀನು ಮತ್ತು ಚೆಕ್‌ಔಟ್',
  'Your cart is empty': 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ',
  'Select exact 3D steaks from a Mangalore Kingfish or order fresh sardines and mackerel by weight.':
    'ಮಂಗಳೂರು ಅಂಜಲ್ ಮೀನಿನ ನಿಖರವಾದ 3D ಸ್ಟೇಕ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ತಾಜಾ ಬೂತಾಯಿ ಮತ್ತು ಬಂಗುಡೆಯನ್ನು ತೂಕದ ಪ್ರಕಾರ ಆರ್ಡರ್ ಮಾಡಿ.',
  'Browse Mangalore Catch': 'ಮಂಗಳೂರು ತಾಜಾ ಮೀನು ನೋಡಿ',
  '3D Steaks:': '3D ಸ್ಟೇಕ್‌ಗಳು:',
  'Remove': 'ತೆಗೆಯಿರಿ',
  'Delivery & Checkout Details': 'ವಿತರಣೆ ಮತ್ತು ಚೆಕ್‌ಔಟ್ ವಿವರಗಳು',
  'Home Delivery': 'ಮನೆ ವಿತರಣೆ',
  '₹40 / seller chilled ride': '₹40 / ಮಾರಾಟಗಾರ ಶೀತಲೀಕೃತ ವಿತರಣೆ',
  'Seller Pickup': 'ಮಾರಾಟಗಾರರಿಂದ ಪಿಕಪ್',
  '₹0 · Collect at harbour': '₹0 · ಬಂದರಿನಲ್ಲಿ ಸಂಗ್ರಹಿಸಿ',
  'Buyer Name': 'ಖರೀದಿದಾರರ ಹೆಸರು',
  'Phone Number': 'ಫೋನ್ ಸಂಖ್ಯೆ',
  'Mangalore Area': 'ಮಂಗಳೂರು ಪ್ರದೇಶ',
  'Landmark': 'ಗುರುತು ಸ್ಥಳ',
  'Street / Flat Address': 'ರಸ್ತೆ / ಮನೆ ವಿಳಾಸ',
  'Cutting / Packing Instructions': 'ಕತ್ತರಿಸುವ / ಪ್ಯಾಕಿಂಗ್ ಸೂಚನೆಗಳು',
  'Fish Subtotal': 'ಮೀನು ಉಪ-ಒಟ್ಟು',
  'Delivery Fee': 'ವಿತರಣಾ ಶುಲ್ಕ',
  'Total (Test-Mode Hold)': 'ಒಟ್ಟು (ಪರೀಕ್ಷಾ-ಮೋಡ್ ಕಾಯ್ದಿರಿಸುವಿಕೆ)',
  'Zero Card Storage · Server Webhook Verified:': 'ಕಾರ್ಡ್ ಸಂಗ್ರಹಣೆ ಇಲ್ಲ · ಸರ್ವರ್ ವೆಬ್‌ಹುಕ್ ಪರಿಶೀಲಿತ:',
  'FISHPICK never collects or stores card numbers. Payment transitions from Initiated → Held strictly through HMAC-SHA256 backend webhook verification (test mode).':
    'ಫಿಶ್‌ಪಿಕ್ ಎಂದಿಗೂ ಕಾರ್ಡ್ ಸಂಖ್ಯೆಗಳನ್ನು ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ. ಪಾವತಿಯು ಪ್ರಾರಂಭಿತ → ಕಾಯ್ದಿರಿಸಿದ ಹಂತಕ್ಕೆ HMAC-SHA256 ಬ್ಯಾಕೆಂಡ್ ವೆಬ್‌ಹುಕ್ ಪರಿಶೀಲನೆಯ ಮೂಲಕ ಮಾತ್ರ ಬದಲಾಗುತ್ತದೆ (ಪರೀಕ್ಷಾ ಮೋಡ್).',
  'Verifying Payment Webhook...': 'ಪಾವತಿ ವೆಬ್‌ಹುಕ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
  'Confirming Order...': 'ಆರ್ಡರ್ ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...',

  // Order Statuses (9-step tracker & badges)
  'Order Placed': 'ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ',
  'Seller Accepted': 'ಮಾರಾಟಗಾರರು ಒಪ್ಪಿದ್ದಾರೆ',
  'Preparing Fish': 'ಮೀನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ',
  'Fish Packed': 'ಮೀನು ಪ್ಯಾಕ್ ಆಗಿದೆ',
  'Ready for Pickup': 'ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧವಾಗಿದೆ',
  'Rider Assigned': 'ರೈಡರ್ ನಿಯೋಜಿಸಲಾಗಿದೆ',
  'Out for Delivery': 'ವಿತರಣೆಗೆ ಹೊರಟಿದೆ',
  'Delivered': 'ವಿತರಿಸಲಾಗಿದೆ',
  'Completed': 'ಪೂರ್ಣಗೊಂಡಿದೆ',
  'Order Rejected': 'ಆರ್ಡರ್ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
  'Order Cancelled': 'ಆರ್ಡರ್ ರದ್ದಾಗಿದೆ',
  'Under Quality Review': 'ಗುಣಮಟ್ಟ ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
  'Refunded': 'ಮರುಪಾವತಿಸಲಾಗಿದೆ',
  'Replacement Requested': 'ಬದಲಿ ಮೀನು ವಿನಂತಿಸಲಾಗಿದೆ',

  // Orders Dashboard Page
  'Sign In to Your Customer Dashboard': 'ನಿಮ್ಮ ಗ್ರಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಲಾಗಿನ್ ಆಗಿ',
  'Track live cutting & weighing proof, selected 3D steak pieces, payment status, and Mangalore delivery addresses.':
    'ನೇರ ಕತ್ತರಿಸುವಿಕೆ ಮತ್ತು ತೂಕದ ಪುರಾವೆ, ಆಯ್ಕೆಮಾಡಿದ 3D ಸ್ಟೇಕ್ ತುಂಡುಗಳು, ಪಾವತಿ ಸ್ಥಿತಿ ಮತ್ತು ಮಂಗಳೂರು ವಿತರಣಾ ವಿಳಾಸಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
  'Orders, Selected Pieces & Profile': 'ಆರ್ಡರ್‌ಗಳು, ಆಯ್ಕೆಮಾಡಿದ ತುಂಡುಗಳು ಮತ್ತು ಪ್ರೊಫೈಲ್',
  'Saved Addresses': 'ಉಳಿಸಿದ ವಿಳಾಸಗಳು',
  'Profile Settings': 'ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  'No orders yet': 'ಇನ್ನೂ ಯಾವುದೇ ಆರ್ಡರ್‌ಗಳಿಲ್ಲ',
  "Explore today's Mangalore catches and pick exact horizontal steaks in our 3D cutting viewer.":
    'ಇಂದಿನ ಮಂಗಳೂರು ತಾಜಾ ಮೀನುಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ನಮ್ಮ 3D ಕತ್ತರಿಸುವ ವೀಕ್ಷಕದಲ್ಲಿ ನಿಖರವಾದ ಅಡ್ಡ ಸ್ಟೇಕ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
  'Explore Fresh Catch': 'ತಾಜಾ ಮೀನು ಅನ್ವೇಷಿಸಿ',
  'Payment:': 'ಪಾವತಿ:',
  'Selected Fish Pieces & Cuts': 'ಆಯ್ಕೆಮಾಡಿದ ಮೀನು ತುಂಡುಗಳು ಮತ್ತು ಕಟ್‌ಗಳು',
  'Weighing & Packing Proof': 'ತೂಕ ಮತ್ತು ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ',
  'Order Slip Verified': 'ಆರ್ಡರ್ ಚೀಟಿ ಪರಿಶೀಲಿತವಾಗಿದೆ',
  'Actual Scale Weight:': 'ನಿಜವಾದ ತೂಕ:',
  'Fisherman will upload scale weight & cut pieces proof once preparation begins.':
    'ಸಿದ್ಧತೆ ಪ್ರಾರಂಭವಾದ ನಂತರ ಮೀನುಗಾರರು ತೂಕ ಮತ್ತು ಕತ್ತರಿಸಿದ ತುಂಡುಗಳ ಪುರಾವೆಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡುತ್ತಾರೆ.',
  'Confirm Delivery & Release Payment': 'ವಿತರಣೆ ದೃಢೀಕರಿಸಿ ಮತ್ತು ಪಾವತಿ ಬಿಡುಗಡೆ ಮಾಡಿ',
  'Rate Fisherman': 'ಮೀನುಗಾರರಿಗೆ ರೇಟಿಂಗ್ ನೀಡಿ',
  'Report Quality Issue (30-Min Window)': 'ಗುಣಮಟ್ಟದ ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ (30 ನಿಮಿಷಗಳ ಅವಧಿ)',
  'Saved Mangalore Addresses': 'ಉಳಿಸಿದ ಮಂಗಳೂರು ವಿಳಾಸಗಳು',
  'No saved addresses yet.': 'ಇನ್ನೂ ಯಾವುದೇ ವಿಳಾಸಗಳನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ.',
  'Add New Address': 'ಹೊಸ ವಿಳಾಸ ಸೇರಿಸಿ',
  'Label (Home / Office)': 'ಹೆಸರು (ಮನೆ / ಕಚೇರಿ)',
  'House / Flat / Road': 'ಮನೆ / ಫ್ಲ್ಯಾಟ್ / ರಸ್ತೆ',
  'Nearby Landmark': 'ಹತ್ತಿರದ ಗುರುತು ಸ್ಥಳ',
  'Save Address': 'ವಿಳಾಸ ಉಳಿಸಿ',
  'No saved fishermen yet. Tap the heart icon on any fish listing to bookmark your preferred Mangalore boat.':
    'ಇನ್ನೂ ಯಾವುದೇ ಮೀನುಗಾರರನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ. ನಿಮ್ಮ ನೆಚ್ಚಿನ ಮಂಗಳೂರು ದೋಣಿಯನ್ನು ಉಳಿಸಲು ಯಾವುದೇ ಮೀನು ಪಟ್ಟಿಯಲ್ಲಿರುವ ಹೃದಯದ ಐಕಾನ್ ಒತ್ತಿ.',
  'Transaction Ref': 'ವಹಿವಾಟು ಉಲ್ಲೇಖ',
  'Amount': 'ಮೊತ್ತ',
  'Status': 'ಸ್ಥಿತಿ',
  'Webhook': 'ವೆಬ್‌ಹುಕ್',
  'Date': 'ದಿನಾಂಕ',
  'HMAC Verified': 'HMAC ಪರಿಶೀಲಿತ',
  'Pending': 'ಬಾಕಿ ಇದೆ',
  'Profile Management': 'ಪ್ರೊಫೈಲ್ ನಿರ್ವಹಣೆ',
  'Keep your name and Mangalore contact phone up to date for riders and fishermen.':
    'ರೈಡರ್‌ಗಳು ಮತ್ತು ಮೀನುಗಾರರಿಗಾಗಿ ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಮಂಗಳೂರು ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ನವೀಕೃತವಾಗಿಡಿ.',
  'Email (Account ID)': 'ಇಮೇಲ್ (ಖಾತೆ ಐಡಿ)',
  'Saving...': 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...',
  'Save Profile Changes': 'ಪ್ರೊಫೈಲ್ ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
  'Rate Your Fisherman': 'ನಿಮ್ಮ ಮೀನುಗಾರರಿಗೆ ರೇಟಿಂಗ್ ನೀಡಿ',
  'Weight Accuracy': 'ತೂಕದ ನಿಖರತೆ',
  'Packaging Quality': 'ಪ್ಯಾಕಿಂಗ್ ಗುಣಮಟ್ಟ',
  'Seller Experience': 'ಮಾರಾಟಗಾರರ ಅನುಭವ',
  'Share how fresh the steaks were...': 'ಸ್ಟೇಕ್‌ಗಳು ಎಷ್ಟು ತಾಜಾವಾಗಿದ್ದವು ಎಂಬುದನ್ನು ಹಂಚಿಕೊಳ್ಳಿ...',
  'Cancel': 'ರದ್ದುಮಾಡಿ',
  'Submit Rating': 'ರೇಟಿಂಗ್ ಸಲ್ಲಿಸಿ',
  'Report Quality Issue (30-Minute Window)': 'ಗುಣಮಟ್ಟದ ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ (30 ನಿಮಿಷಗಳ ಅವಧಿ)',
  'Poor freshness': 'ಕಡಿಮೆ ತಾಜಾತನ',
  'Incorrect weight': 'ತಪ್ಪಾದ ತೂಕ',
  'Wrong fish received': 'ತಪ್ಪಾದ ಮೀನು ಬಂದಿದೆ',
  'Damaged packaging': 'ಹಾನಿಗೊಳಗಾದ ಪ್ಯಾಕಿಂಗ್',
  'Missing steak pieces': 'ಸ್ಟೇಕ್ ತುಂಡುಗಳು ಕಾಣೆಯಾಗಿವೆ',
  'Describe the issue clearly for our Mangalore support team...':
    'ನಮ್ಮ ಮಂಗಳೂರು ಬೆಂಬಲ ತಂಡಕ್ಕಾಗಿ ಸಮಸ್ಯೆಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ವಿವರಿಸಿ...',
  'Submit Quality Claim': 'ಗುಣಮಟ್ಟದ ದೂರು ಸಲ್ಲಿಸಿ',

  // Seller Dashboard Page
  'Fisherman / Seller Account Required': 'ಮೀನುಗಾರ / ಮಾರಾಟಗಾರ ಖಾತೆ ಅಗತ್ಯವಿದೆ',
  'Sign in with a Verified Fisherman demo account (e.g. Harish Mogaveera) to list live catch, track sold vs. available 3D pieces, and upload packing proof.':
    'ತಾಜಾ ಮೀನು ಪಟ್ಟಿ ಮಾಡಲು, ಮಾರಾಟವಾದ ಮತ್ತು ಲಭ್ಯವಿರುವ 3D ತುಂಡುಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಮತ್ತು ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಪರಿಶೀಲಿತ ಮೀನುಗಾರ ಡೆಮೊ ಖಾತೆಯೊಂದಿಗೆ (ಉದಾ. ಹರೀಶ್ ಮೊಗವೀರ) ಲಾಗಿನ್ ಆಗಿ.',
  'Switch to Fisherman Account': 'ಮೀನುಗಾರ ಖಾತೆಗೆ ಬದಲಿಸಿ',
  'Verified Mangalore Fisherman': 'ಪರಿಶೀಲಿತ ಮಂಗಳೂರು ಮೀನುಗಾರ',
  'Alert Sound On': 'ಎಚ್ಚರಿಕೆ ಶಬ್ದ ಚಾಲನೆ',
  'Sound Muted': 'ಶಬ್ದ ಮ್ಯೂಟ್ ಆಗಿದೆ',
  'List Fresh Catch': 'ತಾಜಾ ಮೀನು ಪಟ್ಟಿ ಮಾಡಿ',
  'Pending Orders': 'ಬಾಕಿ ಆರ್ಡರ್‌ಗಳು',
  'Total Orders': 'ಒಟ್ಟು ಆರ್ಡರ್‌ಗಳು',
  'Released Earnings': 'ಬಿಡುಗಡೆಯಾದ ಆದಾಯ',
  'Total Catch Sales': 'ಒಟ್ಟು ಮೀನು ಮಾರಾಟ',
  'Active Catch Listings': 'ಸಕ್ರಿಯ ಮೀನು ಪಟ್ಟಿಗಳು',
  'Create Live Catch': 'ತಾಜಾ ಮೀನು ಸೇರಿಸಿ',
  'Harbour Verification': 'ಬಂದರು ಪರಿಶೀಲನೆ',
  'No incoming orders yet. Once a Mangalore buyer places an order, it appears here automatically without refreshing.':
    'ಇನ್ನೂ ಯಾವುದೇ ಒಳಬರುವ ಆರ್ಡರ್‌ಗಳಿಲ್ಲ. ಮಂಗಳೂರು ಖರೀದಿದಾರರು ಆರ್ಡರ್ ಮಾಡಿದ ತಕ್ಷಣ ರಿಫ್ರೆಶ್ ಮಾಡದೆಯೇ ಇಲ್ಲಿ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಾಣಿಸುತ್ತದೆ.',
  'Seller Harbour Pickup': 'ಬಂದರಿನಿಂದ ನೇರ ಪಿಕಪ್',
  'Delivery Address': 'ವಿತರಣಾ ವಿಳಾಸ',
  'Accept Order': 'ಆರ್ಡರ್ ಸ್ವೀಕರಿಸಿ',
  'Reject Order': 'ಆರ್ಡರ್ ತಿರಸ್ಕರಿಸಿ',
  'Start Preparing': 'ಸಿದ್ಧತೆ ಪ್ರಾರಂಭಿಸಿ',
  'Mark as Packed': 'ಪ್ಯಾಕ್ ಆಗಿದೆ ಎಂದು ಗುರುತಿಸಿ',
  'Upload Packing Proof': 'ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
  'Step 1: Catch Specifications, 3D Model & Fair Pricing':
    'ಹಂತ 1: ಮೀನಿನ ವಿವರಗಳು, 3D ಮಾದರಿ ಮತ್ತು ನ್ಯಾಯಯುತ ಬೆಲೆ',
  'Fish Species': 'ಮೀನಿನ ಜಾತಿ',
  'Display Name': 'ಪ್ರದರ್ಶನ ಹೆಸರು',
  'Size Category': 'ಗಾತ್ರದ ವರ್ಗ',
  'Big Fish (Interactive 3D Steak Picker)': 'ದೊಡ್ಡ ಮೀನು (ಸಂವಾದಾತ್ಮಕ 3D ಸ್ಟೇಕ್ ಆಯ್ಕೆ)',
  'Medium Fish (Sold by Weight)': 'ಮಧ್ಯಮ ಮೀನು (ತೂಕದ ಪ್ರಕಾರ ಮಾರಾಟ)',
  'Small Fish (Sold by Weight)': 'ಸಣ್ಣ ಮೀನು (ತೂಕದ ಪ್ರಕಾರ ಮಾರಾಟ)',
  'Scale Weight (kg)': 'ತೂಕ (ಕೆಜಿ)',
  'Length (cm)': 'ಉದ್ದ (ಸೆಂ.ಮೀ)',
  'Girth (cm)': 'ಸುತ್ತಳತೆ (ಸೆಂ.ಮೀ)',
  'Price / kg (₹)': 'ಬೆಲೆ / ಕೆಜಿ (₹)',
  'Floor Price / kg (₹)': 'ಕನಿಷ್ಠ ಬೆಲೆ / ಕೆಜಿ (₹)',
  'Catch Location': 'ಹಿಡಿದ ಸ್ಥಳ',
  'Freshness Window (Hours)': 'ತಾಜಾತನದ ಅವಧಿ (ಗಂಟೆಗಳು)',
  '4 Hours (Peak Morning)': '4 ಗಂಟೆಗಳು (ಬೆಳಗಿನ ಅತ್ಯಂತ ತಾಜಾ)',
  '6 Hours (Standard Fresh)': '6 ಗಂಟೆಗಳು (ಸಾಮಾನ್ಯ ತಾಜಾ)',
  '8 Hours (Chilled Ice Box)': '8 ಗಂಟೆಗಳು (ಶೀತಲ ಮಂಜುಗಡ್ಡೆ ಪೆಟ್ಟಿಗೆ)',
  'Default Cut Mode': 'ಡೀಫಾಲ್ಟ್ ಕತ್ತರಿಸುವ ವಿಧಾನ',
  'Curry Cut (10 Thick Steaks)': 'ಸಾರು ಕಟ್ (10 ದಪ್ಪ ಸ್ಟೇಕ್‌ಗಳು)',
  'Optional Custom 3D GLB/GLTF Model URL': 'ಐಚ್ಛಿಕ ಕಸ್ಟಮ್ 3D GLB/GLTF ಮಾದರಿ URL',
  "Leave blank to use FISHPICK's true 10-steak anatomical 3D mesh, or paste https://.../fish.glb":
    'ಫಿಶ್‌ಪಿಕ್‌ನ ನೈಜ 10-ಸ್ಟೇಕ್ 3D ಮಾದರಿಯನ್ನು ಬಳಸಲು ಖಾಲಿ ಬಿಡಿ, ಅಥವಾ https://.../fish.glb ಅಂಟಿಸಿ',
  'Describe boat landing time, flesh firmness, and cutting quality...':
    'ದೋಣಿ ಬಂದರು ಸಮಯ, ಮಾಂಸದ ದೃಢತೆ ಮತ್ತು ಕತ್ತರಿಸುವ ಗುಣಮಟ್ಟವನ್ನು ವಿವರಿಸಿ...',
  'Run automated freshness evaluation on your live captures before publishing to buyers.':
    'ಖರೀದಿದಾರರಿಗೆ ಪ್ರಕಟಿಸುವ ಮೊದಲು ನಿಮ್ಮ ನೇರ ಫೋಟೋಗಳ ಮೇಲೆ ಸ್ವಯಂಚಾಲಿತ ತಾಜಾತನ ಮೌಲ್ಯಮಾಪನ ನಡೆಸಿ.',
  'Evaluating...': 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಲಾಗುತ್ತಿದೆ...',
  'Evaluate Freshness Grade': 'ತಾಜಾತನ ದರ್ಜೆ ಪರಿಶೀಲಿಸಿ',
  'Publishing...': 'ಪ್ರಕಟಿಸಲಾಗುತ್ತಿದೆ...',
  'Publish Live Catch': 'ತಾಜಾ ಮೀನು ಪ್ರಕಟಿಸಿ',
  '3D Steak Pieces Inventory': '3D ಸ್ಟೇಕ್ ತುಂಡುಗಳ ದಾಸ್ತಾನು',
  'Fisherman Verification Profile': 'ಮೀನುಗಾರ ಪರಿಶೀಲನಾ ಪ್ರೊಫೈಲ್',
  'Business / Boat Name': 'ವ್ಯಾಪಾರ / ದೋಣಿ ಹೆಸರು',
  'Fishing boat registration, years at Mangalore harbour...':
    'ಮೀನುಗಾರಿಕೆ ದೋಣಿ ನೋಂದಣಿ, ಮಂಗಳೂರು ಬಂದರಿನ ಅನುಭವ...',
  'Verification Document Reference (Demo ID / Boat Reg)': 'ಪರಿಶೀಲನಾ ದಾಖಲೆ ಉಲ್ಲೇಖ (ಡೆಮೊ ಐಡಿ / ದೋಣಿ ನೋಂದಣಿ)',
  'Submit Verification Details': 'ಪರಿಶೀಲನಾ ವಿವರಗಳನ್ನು ಸಲ್ಲಿಸಿ',
  '1. Scale + Slices Proof': '1. ತೂಕ + ತುಂಡುಗಳ ಪುರಾವೆ',
  '2. Cut Fish Slices Proof': '2. ಕತ್ತರಿಸಿದ ಮೀನು ತುಂಡುಗಳ ಪುರಾವೆ',
  'Pending live camera capture': 'ನೇರ ಕ್ಯಾಮೆರಾ ಸೆರೆಹಿಡಿಯುವಿಕೆ ಬಾಕಿ ಇದೆ',
  'Actual Scale Weight (grams)': 'ನಿಜವಾದ ತೂಕ (ಗ್ರಾಂ)',
  'Order slip visible in photo': 'ಫೋಟೋದಲ್ಲಿ ಆರ್ಡರ್ ಚೀಟಿ ಕಾಣಿಸುತ್ತದೆ',
  'Also advance order to Ready for Pickup & assign rider immediately':
    'ಆರ್ಡರ್ ಅನ್ನು ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧಗೊಳಿಸಿ ಮತ್ತು ತಕ್ಷಣ ರೈಡರ್ ನಿಯೋಜಿಸಿ',
  'Submit Proof & Mark Ready for Pickup': 'ಪುರಾವೆ ಸಲ್ಲಿಸಿ ಮತ್ತು ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧಗೊಳಿಸಿ',
  'Upload Proof & Mark as Packed': 'ಪುರಾವೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು ಪ್ಯಾಕ್ ಗುರುತಿಸಿ',

  // Live Camera Capture
  'Step 2: Live Camera Capture (Timestamp + GPS + Fish Slice Guard)':
    'ಹಂತ 2: ನೇರ ಕ್ಯಾಮೆರಾ ಸೆರೆಹಿಡಿಯುವಿಕೆ (ಸಮಯ + GPS + ಮೀನು ತುಂಡು ರಕ್ಷಣೆ)',
  'Fish-Only AI Verified': 'ಮೀನು-ಮಾತ್ರ AI ಪರಿಶೀಲಿತ',
  'Live camera only (no gallery uploads). Every photo stamps live date, time & GPS location directly onto the image and rejects non-fish photos automatically.':
    'ನೇರ ಕ್ಯಾಮೆರಾ ಮಾತ್ರ (ಗ್ಯಾಲರಿ ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ). ಪ್ರತಿ ಫೋಟೋದ ಮೇಲೆ ನೇರ ದಿನಾಂಕ, ಸಮಯ ಮತ್ತು GPS ಸ್ಥಳ ಮುದ್ರೆಯಾಗುತ್ತದೆ ಮತ್ತು ಮೀನಲ್ಲದ ಫೋಟೋಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತಿರಸ್ಕರಿಸುತ್ತದೆ.',
  'Require Fish Slices Only': 'ಮೀನು ತುಂಡುಗಳು ಮಾತ್ರ ಅಗತ್ಯ',
  'Acquiring GPS...': 'GPS ಪಡೆಯಲಾಗುತ್ತಿದೆ...',
  'GPS Pending': 'GPS ಬಾಕಿ ಇದೆ',
  'Verifying Fish / Slice Photo...': 'ಮೀನು / ತುಂಡಿನ ಫೋಟೋ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
  'Starting Camera...': 'ಕ್ಯಾಮೆರಾ ಪ್ರಾರಂಭಿಸಲಾಗುತ್ತಿದೆ...',
  'Enable Live Camera': 'ನೇರ ಕ್ಯಾಮೆರಾ ಚಾಲನೆ ಮಾಡಿ',
  'Record 5s Live Video': '5 ಸೆಕೆಂಡ್ ನೇರ ವಿಡಿಯೋ ರೆಕಾರ್ಡ್ ಮಾಡಿ',
  'Verifying Fish...': 'ಮೀನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
  'Flip': 'ತಿರುಗಿಸಿ',
  'Stop': 'ನಿಲ್ಲಿಸಿ',
  'Live Clock:': 'ನೇರ ಗಡಿಯಾರ:',
  'GPS Locked': 'GPS ಲಾಕ್ ಆಗಿದೆ',
  'Locate GPS': 'GPS ಗುರುತಿಸಿ',
  'Photo Rejected — Not Saved': 'ಫೋಟೋ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ — ಉಳಿಸಲಾಗಿಲ್ಲ',
  'Dismiss': 'ಮುಚ್ಚಿ',
  'Non-Fish Detected': 'ಮೀನಲ್ಲದ ವಸ್ತು ಪತ್ತೆಯಾಗಿದೆ',
  'Next Step →': 'ಮುಂದಿನ ಹಂತ →',
  'Retake': 'ಮತ್ತೆ ತೆಗೆಯಿರಿ',
  'Live Timestamp:': 'ನೇರ ಸಮಯ:',
  'Live Location:': 'ನೇರ ಸ್ಥಳ:',
  'Strict Slice Mode: Only real cut fish slices / steaks are accepted.':
    'ಕಟ್ಟುನಿಟ್ಟಿನ ತುಂಡು ಮೋಡ್: ನೈಜ ಕತ್ತರಿಸಿದ ಮೀನು ತುಂಡುಗಳು / ಸ್ಟೇಕ್‌ಗಳನ್ನು ಮಾತ್ರ ಸ್ವೀಕರಿಸಲಾಗುತ್ತದೆ.',
  'Fish Verification Active: Non-fish photos are automatically rejected.':
    'ಮೀನು ಪರಿಶೀಲನೆ ಸಕ್ರಿಯವಾಗಿದೆ: ಮೀನಲ್ಲದ ಫೋಟೋಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತಿರಸ್ಕರಿಸಲಾಗುತ್ತದೆ.',
  'Live timestamp and GPS coordinates are stamped directly onto every photo at capture time. Gallery uploads are disabled.':
    'ಸೆರೆಹಿಡಿಯುವ ಸಮಯದಲ್ಲಿ ನೇರ ಸಮಯ ಮತ್ತು GPS ನಿರ್ದೇಶಾಂಕಗಳನ್ನು ಪ್ರತಿ ಫೋಟೋದ ಮೇಲೆ ನೇರವಾಗಿ ಮುದ್ರಿಸಲಾಗುತ್ತದೆ. ಗ್ಯಾಲರಿ ಅಪ್‌ಲೋಡ್ ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ.',
  'Verifying cut fish slices...': 'ಕತ್ತರಿಸಿದ ಮೀನು ತುಂಡುಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
  'Starting...': 'ಪ್ರಾರಂಭಿಸಲಾಗುತ್ತಿದೆ...',
  'Open Live Slice Camera': 'ನೇರ ತುಂಡು ಕ್ಯಾಮೆರಾ ತೆರೆಯಿರಿ',
  'Checking Fish Slices...': 'ಮೀನು ತುಂಡುಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
  'Capture Scale + Fish Slices': 'ತೂಕ + ಮೀನು ತುಂಡುಗಳನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ',
  'Capture Cut Fish Slices': 'ಕತ್ತರಿಸಿದ ಮೀನು ತುಂಡುಗಳನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ',

  // Rider Dashboard Page
  'Delivery Rider Account Required': 'ವಿತರಣಾ ರೈಡರ್ ಖಾತೆ ಅಗತ್ಯವಿದೆ',
  'Sign in with the Mangalore Rider demo account (Karthik Poojary) to manage chilled harbour pickups and doorstep deliveries.':
    'ಶೀತಲೀಕೃತ ಬಂದರು ಪಿಕಪ್‌ಗಳು ಮತ್ತು ಮನೆ ವಿತರಣೆಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಮಂಗಳೂರು ರೈಡರ್ ಡೆಮೊ ಖಾತೆಯೊಂದಿಗೆ (ಕಾರ್ತಿಕ್ ಪೂಜಾರಿ) ಲಾಗಿನ್ ಆಗಿ.',
  'Switch to Rider Account': 'ರೈಡರ್ ಖಾತೆಗೆ ಬದಲಿಸಿ',
  'Mangalore Chilled Fleet': 'ಮಂಗಳೂರು ಶೀತಲೀಕೃತ ವಿತರಣಾ ತಂಡ',
  'Rider Delivery Tasks': 'ರೈಡರ್ ವಿತರಣಾ ಕಾರ್ಯಗಳು',
  'Active Rider:': 'ಸಕ್ರಿಯ ರೈಡರ್:',
  'Assigned Tasks': 'ನಿಯೋಜಿತ ಕಾರ್ಯಗಳು',
  'No pickup or delivery tasks assigned right now. Orders appear here as soon as a fisherman marks packing proof ready!':
    'ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಪಿಕಪ್ ಅಥವಾ ವಿತರಣಾ ಕಾರ್ಯಗಳಿಲ್ಲ. ಮೀನುಗಾರರು ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ ಸಿದ್ಧಗೊಳಿಸಿದ ತಕ್ಷಣ ಆರ್ಡರ್‌ಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ!',
  'Buyer Delivery': 'ಖರೀದಿದಾರರ ವಿತರಣೆ',
  'Confirm Insulated Pickup from Fisherman': 'ಮೀನುಗಾರರಿಂದ ಶೀತಲ ಪಿಕಪ್ ದೃಢೀಕರಿಸಿ',
  'Start Out for Delivery': 'ವಿತರಣೆಗೆ ಹೊರಡಿ',
  'Delivery proof note (e.g. Handed chilled pack to buyer at gate)':
    'ವಿತರಣಾ ಪುರಾವೆ ಟಿಪ್ಪಣಿ (ಉದಾ. ಗೇಟ್ ಬಳಿ ಖರೀದಿದಾರರಿಗೆ ಶೀತಲ ಪ್ಯಾಕ್ ನೀಡಲಾಗಿದೆ)',
  'Mark Delivered & Submit Proof': 'ವಿತರಿಸಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ ಮತ್ತು ಪುರಾವೆ ಸಲ್ಲಿಸಿ',

  // Admin Dashboard Page
  'Platform Admin Account Required': 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಆಡಳಿತ ಖಾತೆ ಅಗತ್ಯವಿದೆ',
  'Sign in with the FISHPICK Admin demo account to approve seller verifications, manage complaints, and oversee Mangalore marketplace activity.':
    'ಮಾರಾಟಗಾರರ ಪರಿಶೀಲನೆಗಳನ್ನು ಅನುಮೋದಿಸಲು, ದೂರುಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಮತ್ತು ಮಂಗಳೂರು ಮಾರುಕಟ್ಟೆ ಚಟುವಟಿಕೆಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಲು ಫಿಶ್‌ಪಿಕ್ ಆಡಳಿತ ಡೆಮೊ ಖಾತೆಯೊಂದಿಗೆ ಲಾಗಿನ್ ಆಗಿ.',
  'Switch to Admin Account': 'ಆಡಳಿತ ಖಾತೆಗೆ ಬದಲಿಸಿ',
  'FISHPICK Operations · Mangalore': 'ಫಿಶ್‌ಪಿಕ್ ಕಾರ್ಯಾಚರಣೆ · ಮಂಗಳೂರು',
  'Admin Governance Console': 'ಆಡಳಿತ ನಿಯಂತ್ರಣ ಕನ್ಸೋಲ್',
  'Total Buyers': 'ಒಟ್ಟು ಖರೀದಿದಾರರು',
  'Registered Sellers': 'ನೋಂದಾಯಿತ ಮಾರಾಟಗಾರರು',
  'Pending Verifs': 'ಬಾಕಿ ಪರಿಶೀಲನೆಗಳು',
  'Active Catch': 'ಸಕ್ರಿಯ ಮೀನುಗಳು',
  'Open Complaints': 'ತೆರೆದ ದೂರುಗಳು',
  'Approve Seller': 'ಮಾರಾಟಗಾರರನ್ನು ಅನುಮೋದಿಸಿ',
  'Request Info': 'ಮಾಹಿತಿ ಕೇಳಿ',
  'Reject': 'ತಿರಸ್ಕರಿಸಿ',
  'Approve Simulated Refund': 'ಸಿಮ್ಯುಲೇಟೆಡ್ ಮರುಪಾವತಿ ಅನುಮೋದಿಸಿ',
  'Approve Replacement': 'ಬದಲಿ ಅನುಮೋದಿಸಿ',
  'Fish': 'ಮೀನು',
  'Size': 'ಗಾತ್ರ',
  'Stock': 'ದಾಸ್ತಾನು',
  'Price/kg': 'ಬೆಲೆ/ಕೆಜಿ',
  'Grade': 'ದರ್ಜೆ',
  'Name': 'ಹೆಸರು',
  'Role': 'ಪಾತ್ರ',
  'Action': 'ಕ್ರಿಯೆ',
  'Suspended': 'ಅಮಾನತುಗೊಂಡಿದೆ',
  'Active': 'ಸಕ್ರಿಯ',
  'Reinstate': 'ಮರುಸ್ಥಾಪಿಸಿ',
  'Suspend': 'ಅಮಾನತುಗೊಳಿಸಿ',

  // Demo Accounts & Seller Names
  'Mogaveera Fresh Catch · Bunder': 'ಮೊಗವೀರ ತಾಜಾ ಮೀನು · ಬಂದರು',
  'Panambur Dawn Boat Catch': 'ಪಣಂಬೂರು ಮುಂಜಾನೆ ದೋಣಿ ಮೀನು',
  'Customer · Kadri, Mangalore': 'ಗ್ರಾಹಕ · ಕದ್ರಿ, ಮಂಗಳೂರು',
  'Customer · Bejai, Mangalore': 'ಗ್ರಾಹಕ · ಬಿಜೈ, ಮಂಗಳೂರು',
  'Verified Fisherman · Bunder Harbour': 'ಪರಿಶೀಲಿತ ಮೀನುಗಾರ · ಬಂದರು ಹಾರ್ಬರ್',
  'Verified Fisherman · Panambur Wharf': 'ಪರಿಶೀಲಿತ ಮೀನುಗಾರ · ಪಣಂಬೂರು ವಾರ್ಫ್',
  'Mangalore Chilled Delivery Rider': 'ಮಂಗಳೂರು ಶೀತಲೀಕೃತ ವಿತರಣಾ ರೈಡರ್',
  'Platform Governance Admin': 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಆಡಳಿತಗಾರ',

  // Common Short Labels, Statuses & React-Split JSX Fragments
  'available now': 'ಈಗ ಲಭ್ಯವಿದೆ',
  'reserved': 'ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'sold': 'ಮಾರಾಟವಾಗಿದೆ',
  'active': 'ಸಕ್ರಿಯ',
  'approved': 'ಅನುಮೋದಿತ',
  'rejected': 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
  'held': 'ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
  'released': 'ಬಿಡುಗಡೆಯಾಗಿದೆ',
  'refunded': 'ಮರುಪಾವತಿಸಲಾಗಿದೆ',
  'assigned': 'ನಿಯೋಜಿಸಲಾಗಿದೆ',
  'picked up': 'ಪಿಕಪ್ ಮಾಡಲಾಗಿದೆ',
  'delivered': 'ವಿತರಿಸಲಾಗಿದೆ',
  'open': 'ಲಭ್ಯ',
  'resolved': 'ಪರಿಹರಿಸಲಾಗಿದೆ',
  'pending': 'ಬಾಕಿ ಇದೆ',
  'curry cut': 'ಸಾರು ಕಟ್',
  'fry cut': 'ಫ್ರೈ ಕಟ್',
  'boneless fillet': 'ಮುಳ್ಳಿಲ್ಲದ ಫಿಲೆಟ್',
  'cleaned': 'ಸ್ವಚ್ಛಗೊಳಿಸಲಾಗಿದೆ',
  'Up to': 'ಗರಿಷ್ಠ',
  'picked': 'ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ',
  'km away': 'ಕಿ.ಮೀ ದೂರ',
  'Section Price (': 'ವಿಭಾಗದ ಬೆಲೆ (',
  '/kg)': '/ಕೆಜಿ)',
  'All': 'ಎಲ್ಲಾ',
  'Cross-Sectional': 'ಅಡ್ಡ-ಕತ್ತರಿಸಿದ',
  'Portions': 'ಭಾಗಗಳು',
  '(Head → Tail)': '(ತಲೆ → ಬಾಲ)',
  '· View:': '· ನೋಟ:',
  'View:': 'ನೋಟ:',
  'ORBIT360': '360°',
  'sections claimed ·': 'ವಿಭಾಗಗಳು ಆಯ್ಕೆಯಾಗಿವೆ ·',
  'of': '/',
  'Freshness Grade': 'ತಾಜಾತನ ದರ್ಜೆ',
  '· Confidence': '· ವಿಶ್ವಾಸಾರ್ಹತೆ',
  '% confidence)': '% ವಿಶ್ವಾಸಾರ್ಹತೆ)',
  'kg left': 'ಕೆಜಿ ಬಾಕಿ',
  '/kg (Floor': '/ಕೆಜಿ (ಕನಿಷ್ಠ',
  'Captured': 'ಸೆರೆಹಿಡಿಯಲಾಗಿದೆ',
  'seer': 'ಸೀರ್',
  'Signed out of FISHPICK.': 'ಫಿಶ್‌ಪಿಕ್‌ನಿಂದ ಲಾಗೌಟ್ ಆಗಿದೆ.',
  'Updated saved fishermen list.': 'ಉಳಿಸಿದ ಮೀನುಗಾರರ ಪಟ್ಟಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.',
  'Customer profile updated.': 'ಗ್ರಾಹಕ ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಲಾಗಿದೆ.',
  'Delivery confirmed! Payment released to the fisherman.':
    'ವಿತರಣೆ ದೃಢಪಟ್ಟಿದೆ! ಪಾವತಿಯನ್ನು ಮೀನುಗಾರರಿಗೆ ಬಿಡುಗಡೆ ಮಾಡಲಾಗಿದೆ.',
  'Thank you for rating your fisherman!': 'ನಿಮ್ಮ ಮೀನುಗಾರರಿಗೆ ರೇಟಿಂಗ್ ನೀಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು!',
  'Saved new Mangalore delivery address.': 'ಹೊಸ ಮಂಗಳೂರು ವಿತರಣಾ ವಿಳಾಸವನ್ನು ಉಳಿಸಲಾಗಿದೆ.',
  'Live catch published to Mangalore marketplace!': 'ತಾಜಾ ಮೀನನ್ನು ಮಂಗಳೂರು ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಪ್ರಕಟಿಸಲಾಗಿದೆ!',
  'Seller verification details submitted for admin approval.':
    'ಆಡಳಿತ ಅನುಮೋದನೆಗಾಗಿ ಮಾರಾಟಗಾರರ ಪರಿಶೀಲನಾ ವಿವರಗಳನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ.',
  'Updated distance calculations using your current location.':
    'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಬಳಸಿ ದೂರದ ಲೆಕ್ಕಾಚಾರವನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.',
  'Location permission denied. Using Kadri, Mangalore as default.':
    'ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಡೀಫಾಲ್ಟ್ ಆಗಿ ಕದ್ರಿ, ಮಂಗಳೂರು ಬಳಸಲಾಗುತ್ತಿದೆ.',
  'Please sign in as a buyer to reserve fish steaks.':
    'ಮೀನು ಸ್ಟೇಕ್‌ಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲು ದಯವಿಟ್ಟು ಖರೀದಿದಾರರಾಗಿ ಲಾಗಿನ್ ಆಗಿ.',
  'Select at least one available steak section first.':
    'ಮೊದಲು ಕನಿಷ್ಠ ಒಂದು ಲಭ್ಯವಿರುವ ಸ್ಟೇಕ್ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
  'Removed item and released any piece reservation.':
    'ಐಟಂ ತೆಗೆಯಲಾಗಿದೆ ಮತ್ತು ತುಂಡಿನ ಕಾಯ್ದಿರಿಸುವಿಕೆಯನ್ನು ಬಿಡುಗಡೆ ಮಾಡಲಾಗಿದೆ.',
  'Your cart is empty.': 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ.',
};

const LOWERCASE_EXACT_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(EXACT_KN_PHRASES).map(([k, v]) => [k.toLowerCase(), v]),
);

const VIEW_NAME_KN: Record<string, string> = {
  RESET: 'ಮರುಹೊಂದಿಸಿ',
  FRONT: 'ಮುಂಭಾಗ',
  BACK: 'ಹಿಂಭಾಗ',
  LEFT: 'ಎಡಭಾಗ',
  RIGHT: 'ಬಲಭಾಗ',
  TOP: 'ಮೇಲ್ಭಾಗ',
  BOTTOM: 'ಕೆಳಭಾಗ',
  ORBIT360: '360°',
};

const ROLE_NAME_KN: Record<string, string> = {
  buyer: 'ಖರೀದಿದಾರ',
  seller: 'ಮಾರಾಟಗಾರ',
  fisherman: 'ಮೀನುಗಾರ',
  rider: 'ರೈಡರ್',
  admin: 'ಆಡಳಿತಗಾರ',
};

/**
 * Dynamic template translation rules for interpolated UI strings.
 */
const DYNAMIC_KN_RULES: ReadonlyArray<{
  pattern: RegExp;
  replace: (...args: string[]) => string;
}> = [
  {
    pattern: /^Section\s+(\d+)$/i,
    replace: (_m, num) => `ವಿಭಾಗ ${num}`,
  },
  {
    pattern: /^Individual 3D Steak Inspection\s*·\s*Section\s+(\d+)$/i,
    replace: (_m, num) => `ವೈಯಕ್ತಿಕ 3D ಸ್ಟೇಕ್ ಪರಿಶೀಲನೆ · ವಿಭಾಗ ${num}`,
  },
  {
    pattern: /^Inspect Section\s+(\d+)\s+in Enlarged 3D$/i,
    replace: (_m, num) => `ವಿಭಾಗ ${num} ಅನ್ನು ದೊಡ್ಡ 3D ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ`,
  },
  {
    pattern: /^Selected \(Section\s+(\d+)\)\s*[—-]\s*Remove$/i,
    replace: (_m, num) => `ಆಯ್ಕೆಯಾಗಿದೆ (ವಿಭಾಗ ${num}) — ತೆಗೆಯಿರಿ`,
  },
  {
    pattern: /^Add Section\s+(\d+)\s+to Cart$/i,
    replace: (_m, num) => `ವಿಭಾಗ ${num} ಅನ್ನು ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ`,
  },
  {
    pattern: /^Isolating Section\s+(\d+)\s+in 3D\.\.\.$/i,
    replace: (_m, num) => `ವಿಭಾಗ ${num} ಅನ್ನು 3D ನಲ್ಲಿ ಪ್ರತ್ಯೇಕಿಸಲಾಗುತ್ತಿದೆ...`,
  },
  {
    pattern: /^All\s+(\d+)\s+Cross-Sectional\s+(Steaks|Portions)\s*\(Head\s*→\s*Tail\)$/i,
    replace: (_m, count, kind) =>
      `ಎಲ್ಲಾ ${count} ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ${kind.toLowerCase() === 'portions' ? 'ಭಾಗಗಳು' : 'ಸ್ಟೇಕ್‌ಗಳು'} (ತಲೆ → ಬಾಲ)`,
  },
  {
    pattern: /^Add\s+(\d+)\s+Selected\s+Steaks?\s+to Cart$/i,
    replace: (_m, count) => `ಆಯ್ಕೆಮಾಡಿದ ${count} ಸ್ಟೇಕ್‌ಗಳನ್ನು ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ`,
  },
  {
    pattern: /^Add\s+([\d.]+)\s*(kg|g)\s*\((₹[\d,]+)\)$/i,
    replace: (_m, qty, unit, price) =>
      `${qty} ${unit.toLowerCase() === 'kg' ? 'ಕೆಜಿ' : 'ಗ್ರಾಂ'} ಸೇರಿಸಿ (${price})`,
  },
  {
    pattern: /^Caught\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\s+ago$/i,
    replace: (_m, n) => `${n} ಗಂಟೆಗಳ ಹಿಂದೆ ಹಿಡಿದದ್ದು`,
  },
  {
    pattern: /^Caught\s+(\d+)\s*(mins?|minutes?)\s+ago$/i,
    replace: (_m, n) => `${n} ನಿಮಿಷಗಳ ಹಿಂದೆ ಹಿಡಿದದ್ದು`,
  },
  {
    pattern: /^Freshness Grade\s+([A-C])$/i,
    replace: (_m, g) => `ತಾಜಾತನ ದರ್ಜೆ ${g.toUpperCase()}`,
  },
  {
    pattern: /^Freshness Grade\s+([A-C])\s*\((\d+)%\s*confidence\)$/i,
    replace: (_m, g, pct) => `ತಾಜಾತನ ದರ್ಜೆ ${g.toUpperCase()} (${pct}% ವಿಶ್ವಾಸಾರ್ಹತೆ)`,
  },
  {
    pattern: /^Grade\s+([A-C])$/i,
    replace: (_m, g) => `ದರ್ಜೆ ${g.toUpperCase()}`,
  },
  {
    pattern: /^Confidence\s+(\d+)%$/i,
    replace: (_m, pct) => `ವಿಶ್ವಾಸಾರ್ಹತೆ ${pct}%`,
  },
  {
    pattern: /^(\d+)\/(\d+)\s+open$/i,
    replace: (_m, open, total) => `${open}/${total} ಲಭ್ಯ`,
  },
  {
    pattern: /^(\d+)\s+of\s+(\d+)\s+sections claimed$/i,
    replace: (_m, claimed, total) => `${total} ವಿಭಾಗಗಳಲ್ಲಿ ${claimed} ಆಯ್ಕೆಯಾಗಿದೆ`,
  },
  {
    pattern: /^(\d+)\s+available$/i,
    replace: (_m, n) => `${n} ಲಭ್ಯವಿದೆ`,
  },
  {
    pattern: /^(\d+)\s+picked$/i,
    replace: (_m, n) => `${n} ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ`,
  },
  {
    pattern: /^Up to\s+(\d+)\s*km$/i,
    replace: (_m, n) => `${n} ಕಿ.ಮೀ ವರೆಗೆ`,
  },
  {
    pattern: /^([\d.]+)\s*km away$/i,
    replace: (_m, n) => `${n} ಕಿ.ಮೀ ದೂರ`,
  },
  {
    pattern: /^([\d.]+)\s*km$/i,
    replace: (_m, n) => `${n} ಕಿ.ಮೀ`,
  },
  {
    pattern: /^~?(\d+)\s*mm$/i,
    replace: (_m, n) => `~${n} ಮಿ.ಮೀ`,
  },
  {
    pattern: /^(\d+)\s*min$/i,
    replace: (_m, n) => `${n} ನಿಮಿಷ`,
  },
  {
    pattern: /^([\d.]+)\s*kg$/i,
    replace: (_m, n) => `${n} ಕೆಜಿ`,
  },
  {
    pattern: /^([\d.]+)\s*g$/i,
    replace: (_m, n) => `${n} ಗ್ರಾಂ`,
  },
  {
    pattern: /^([\d.]+)\s*cm$/i,
    replace: (_m, n) => `${n} ಸೆಂ.ಮೀ`,
  },
  {
    pattern: /^Section Price\s*\((₹[\d,]+)\/kg\)$/i,
    replace: (_m, price) => `ವಿಭಾಗದ ಬೆಲೆ (${price}/ಕೆಜಿ)`,
  },
  {
    pattern: /^View:\s*([A-Z0-9]+)$/i,
    replace: (_m, v) => `ನೋಟ: ${VIEW_NAME_KN[v.toUpperCase()] ?? v}`,
  },
  {
    pattern: /^Pay\s+(₹[\d,]+)\s*\(Test Mode\)\s*&\s*Place Order$/i,
    replace: (_m, amt) => `${amt} ಪಾವತಿಸಿ (ಪರೀಕ್ಷಾ ಮೋಡ್) ಮತ್ತು ಆರ್ಡರ್ ಮಾಡಿ`,
  },
  {
    pattern: /^Your Seafood Cart\s*\((\d+)\)$/i,
    replace: (_m, n) => `ನಿಮ್ಮ ಮೀನು ಕಾರ್ಟ್ (${n})`,
  },
  {
    pattern: /^Orders\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಆರ್ಡರ್‌ಗಳು (${n})`,
  },
  {
    pattern: /^Saved Fishermen\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಉಳಿಸಿದ ಮೀನುಗಾರರು (${n})`,
  },
  {
    pattern: /^Payments\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಪಾವತಿಗಳು (${n})`,
  },
  {
    pattern: /^Current Live Orders\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಪ್ರಸ್ತುತ ನೇರ ಆರ್ಡರ್‌ಗಳು (${n})`,
  },
  {
    pattern: /^Order History\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಆರ್ಡರ್ ಇತಿಹಾಸ (${n})`,
  },
  {
    pattern: /^Incoming Orders\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಒಳಬರುವ ಆರ್ಡರ್‌ಗಳು (${n})`,
  },
  {
    pattern: /^(\d+)\s+Pending$/i,
    replace: (_m, n) => `${n} ಬಾಕಿ`,
  },
  {
    pattern: /^Stock & 3D Pieces\s*\((\d+)\)$/i,
    replace: (_m, n) => `ದಾಸ್ತಾನು ಮತ್ತು 3D ತುಂಡುಗಳು (${n})`,
  },
  {
    pattern: /^Seller Verifications\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಮಾರಾಟಗಾರರ ಪರಿಶೀಲನೆಗಳು (${n})`,
  },
  {
    pattern: /^Complaints & Refunds\s*\((\d+)\)$/i,
    replace: (_m, n) => `ದೂರುಗಳು ಮತ್ತು ಮರುಪಾವತಿಗಳು (${n})`,
  },
  {
    pattern: /^All Listings\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಎಲ್ಲಾ ಪಟ್ಟಿಗಳು (${n})`,
  },
  {
    pattern: /^User Management\s*\((\d+)\)$/i,
    replace: (_m, n) => `ಬಳಕೆದಾರರ ನಿರ್ವಹಣೆ (${n})`,
  },
  {
    pattern: /^Register as\s+(\w+)$/i,
    replace: (_m, role) => `${ROLE_NAME_KN[role.toLowerCase()] ?? role} ಆಗಿ ನೋಂದಾಯಿಸಿ`,
  },
  {
    pattern: /^Request\s+(refund|replacement)$/i,
    replace: (_m, act) =>
      act.toLowerCase() === 'refund' ? 'ಮರುಪಾವತಿ ವಿನಂತಿಸಿ' : 'ಬದಲಿ ವಿನಂತಿಸಿ',
  },
  {
    pattern: /^Freshness\s+(\d+)\/5$/i,
    replace: (_m, n) => `ತಾಜಾತನ ${n}/5`,
  },
  {
    pattern: /^Weight Accuracy\s+(\d+)\/5$/i,
    replace: (_m, n) => `ತೂಕದ ನಿಖರತೆ ${n}/5`,
  },
  {
    pattern: /^Packaging\s+(\d+)\/5$/i,
    replace: (_m, n) => `ಪ್ಯಾಕಿಂಗ್ ${n}/5`,
  },
  {
    pattern: /^Rated\s+([\d.]+)\/5$/i,
    replace: (_m, n) => `ರೇಟಿಂಗ್ ${n}/5`,
  },
  {
    pattern: /^Available:\s*(\d+)$/i,
    replace: (_m, n) => `ಲಭ್ಯ: ${n}`,
  },
  {
    pattern: /^Reserved:\s*(\d+)$/i,
    replace: (_m, n) => `ಕಾಯ್ದಿರಿಸಿದ: ${n}`,
  },
  {
    pattern: /^Sold:\s*(\d+)$/i,
    replace: (_m, n) => `ಮಾರಾಟವಾದ: ${n}`,
  },
  {
    pattern: /^Boat\s+([A-Z0-9-]+)$/i,
    replace: (_m, reg) => `ದೋಣಿ ${reg}`,
  },
  {
    pattern: /^(\d+)\s*\/\s*(\d+)\s+Captured$/i,
    replace: (_m, a, b) => `${a} / ${b} ಸೆರೆಹಿಡಿಯಲಾಗಿದೆ`,
  },
  {
    pattern: /^©\s*(\d{4})\s+FISHPICK Mangalore\s*·\s*Expanding across Udupi, Kundapura & Karwar$/i,
    replace: (_m, yr) => `© ${yr} ಫಿಶ್‌ಪಿಕ್ ಮಂಗಳೂರು · ಉಡುಪಿ, ಕುಂದಾಪುರ ಮತ್ತು ಕಾರವಾರಕ್ಕೆ ವಿಸ್ತರಿಸುತ್ತಿದೆ`,
  },
  {
    pattern: /^Signed in as\s+(.+?)\s+\((\w+)\)$/i,
    replace: (_m, name, role) => `${name} (${ROLE_NAME_KN[role.toLowerCase()] ?? role}) ಆಗಿ ಲಾಗಿನ್ ಆಗಿದೆ`,
  },
  {
    pattern: /^Welcome to FISHPICK,\s+(.+?)!$/i,
    replace: (_m, name) => `ಫಿಶ್‌ಪಿಕ್‌ಗೆ ಸ್ವಾಗತ, ${name}!`,
  },
  {
    pattern: /^Reserved\s+(\d+)\s+steak sections?\s+and added to your cart!$/i,
    replace: (_m, n) => `${n} ಸ್ಟೇಕ್ ವಿಭಾಗಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ!`,
  },
  {
    pattern: /^Selected all\s+(\d+)\s+available steak sections\.$/i,
    replace: (_m, n) => `ಲಭ್ಯವಿರುವ ಎಲ್ಲಾ ${n} ಸ್ಟೇಕ್ ವಿಭಾಗಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ.`,
  },
  {
    pattern: /^Order placed! Code\s+([A-Z0-9-]+)\s+sent live to your fisherman\.$/i,
    replace: (_m, code) => `ಆರ್ಡರ್ ಆಗಿದೆ! ಕೋಡ್ ${code} ನಿಮ್ಮ ಮೀನುಗಾರರಿಗೆ ನೇರವಾಗಿ ಕಳುಹಿಸಲಾಗಿದೆ.`,
  },
  {
    pattern: /^Freshness evaluated:\s*Grade\s+([A-C])$/i,
    replace: (_m, g) => `ತಾಜಾತನ ಮೌಲ್ಯಮಾಪನ: ದರ್ಜೆ ${g.toUpperCase()}`,
  },
  {
    pattern: /^Your offer:\s*(₹[\d,]+)\/kg$/i,
    replace: (_m, price) => `ನಿಮ್ಮ ದರ: ${price}/ಕೆಜಿ`,
  },
  {
    pattern: /^Prawn Portion Pack\s+(\d+)$/i,
    replace: (_m, n) => `ಸಿಗಡಿ ಭಾಗ ಪ್ಯಾಕ್ ${n}`,
  },
  {
    pattern: /^(.+?)\s+(Tawa Slice|Fry Slice|Ring Slice|Medallion Slice)\s+(\d+)$/i,
    replace: (_m, prefix, kind, num) => {
      const pKn = translateTextToKannada(prefix);
      const kMap: Record<string, string> = {
        'tawa slice': 'ತವಾ ತುಂಡು',
        'fry slice': 'ಫ್ರೈ ತುಂಡು',
        'ring slice': 'ರಿಂಗ್ ತುಂಡು',
        'medallion slice': 'ಮೆಡಾಲಿಯನ್ ತುಂಡು',
      };
      return `${pKn} ${kMap[kind.toLowerCase()] ?? 'ತುಂಡು'} ${num}`;
    },
  },
];

/**
 * Ordered longest-first glossary fallback for compound or dynamic strings
 * (e.g. Mangalore areas, seller/wharf locations, React-split text fragments, units).
 */
const GLOSSARY_PAIRS: ReadonlyArray<readonly [string, string]> = [
  // Multi-word UI fragments & prefixes
  ['Universal 3D Fish Cutting Studio', 'ಸಾರ್ವತ್ರಿಕ 3D ಮೀನು ಕತ್ತರಿಸುವ ಸ್ಟುಡಿಯೋ'],
  ['Calculated from', 'ಲೆಕ್ಕಹಾಕಿದ ಸ್ಥಳ:'],
  ['Harbour Direct', 'ನೇರ ಬಂದರಿನಿಂದ'],
  ['Customer Dashboard', 'ಗ್ರಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್'],
  ['Live Fish Slice Packing Proof', 'ನೇರ ಮೀನು ತುಂಡು ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ'],
  ['New Live Order Received', 'ಹೊಸ ನೇರ ಆರ್ಡರ್ ಬಂದಿದೆ'],
  ['Packing Proof Uploaded', 'ಪ್ಯಾಕಿಂಗ್ ಪುರಾವೆ ಅಪ್‌ಲೋಡ್ ಆಗಿದೆ'],
  ['Current Status:', 'ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ:'],
  ['Any held test-mode payment has been refunded and fish stock released.', 'ಕಾಯ್ದಿರಿಸಿದ ಪರೀಕ್ಷಾ ಪಾವತಿಯನ್ನು ಮರುಪಾವತಿಸಲಾಗಿದೆ ಮತ್ತು ಮೀನು ದಾಸ್ತಾನು ಬಿಡುಗಡೆ ಮಾಡಲಾಗಿದೆ.'],
  ['No verified fish capture yet for', 'ಇನ್ನೂ ಪರಿಶೀಲಿತ ಮೀನು ಫೋಟೋ ಇಲ್ಲ:'],
  ['Verified Live Capture', 'ಪರಿಶೀಲಿತ ನೇರ ಸೆರೆಹಿಡಿಯುವಿಕೆ'],
  ['Verification Status:', 'ಪರಿಶೀಲನಾ ಸ್ಥಿತಿ:'],
  ['Arabian Sea', 'ಅರಬ್ಬೀ ಸಮುದ್ರ'],
  ['Ullal–Bunder Coastal Reef', 'ಉಳ್ಳಾಲ–ಬಂದರು ಕರಾವಳಿ ಬಂಡೆ'],
  ['Deep Sea', 'ಆಳ ಸಮುದ್ರ'],
  ['Off Panambur Harbour', 'ಪಣಂಬೂರು ಬಂದರಿನ ಆಚೆ'],
  ['Bunder Coastal Nets', 'ಬಂದರು ಕರಾವಳಿ ಬಲೆಗಳು'],
  ['Bunder Harbour Boats', 'ಬಂದರು ಹಾರ್ಬರ್ ದೋಣಿಗಳು'],
  ['Bunder Harbour Jetty', 'ಬಂದರು ಹಾರ್ಬರ್ ಜೆಟ್ಟಿ'],
  ['Panambur Coastal Waters', 'ಪಣಂಬೂರು ಕರಾವಳಿ ಸಮುದ್ರ'],
  ['Panambur Shallow Sandbanks', 'ಪಣಂಬೂರು ಮರಳು ದಂಡೆ'],
  ['Mangalore Coast', 'ಮಂಗಳೂರು ಕರಾವಳಿ'],
  ['Bunder Harbour', 'ಬಂದರು ಹಾರ್ಬರ್'],
  ['Old Port Bunder', 'ಹಳೆ ಬಂದರು'],
  ['Hoige Bazaar', 'ಹೊಯ್ಗೆ ಬಜಾರ್'],
  ['Kankanady', 'ಕಂಕನಾಡಿ'],
  ['Derebail', 'ದೇರೆಬೈಲ್'],
  ['Surathkal', 'ಸುರತ್ಕಲ್'],
  ['Tannirbhavi', 'ತಣ್ಣೀರುಬಾವಿ'],
  ['Panambur', 'ಪಣಂಬೂರು'],
  ['Falnir', 'ಫಲ್ನೀರ್'],
  ['Lalbagh', 'ಲಾಲ್‌ಬಾಗ್'],
  ['Pandeshwar', 'ಪಾಂಡೇಶ್ವರ'],
  ['Kodialbail', 'ಕೊಡಿಯಾಲ್‌ಬೈಲ್'],
  ['Urwa', 'ಉರ್ವ'],
  ['Bejai', 'ಬಿಜೈ'],
  ['Kadri', 'ಕದ್ರಿ'],
  ['Ullal', 'ಉಳ್ಳಾಲ'],
  ['Bunder', 'ಬಂದರು'],
  ['Mangalore', 'ಮಂಗಳೂರು'],
  ['Karnataka', 'ಕರ್ನಾಟಕ'],
  ['Udupi', 'ಉಡುಪಿ'],
  ['Kundapura', 'ಕುಂದಾಪುರ'],
  ['Karwar', 'ಕಾರವಾರ'],
  ['FISHPICK', 'ಫಿಶ್‌ಪಿಕ್'],
  ['FishPick', 'ಫಿಶ್‌ಪಿಕ್'],

  // Species & Seafood terms
  ['Yellowfin Tuna', 'ಹಳದಿ ರೆಕ್ಕೆ ಟ್ಯೂನಾ'],
  ['Silver Pomfret', 'ಬೆಳ್ಳಿ ಪಾಂಫ್ರೆಟ್'],
  ['Indian Mackerel', 'ಭಾರತೀಯ ಬಂಗುಡೆ'],
  ['Oil Sardines', 'ತೈಲ ಬೂತಾಯಿ'],
  ['Oil Sardine', 'ತೈಲ ಬೂತಾಯಿ'],
  ['Lady Fish', 'ಕಾಣೆ ಮೀನು'],
  ['Seer Fish', 'ಸೀರ್ ಮೀನು'],
  ['Kingfish', 'ಕಿಂಗ್‌ಫಿಶ್'],
  ['Surmai', 'ಸುರ್ಮೈ'],
  ['Vanjaram', 'ವಂಜರಂ'],
  ['Anjal', 'ಅಂಜಲ್'],
  ['Seer', 'ಸೀರ್'],
  ['Pomfret', 'ಪಾಂಫ್ರೆಟ್'],
  ['Mackerel', 'ಬಂಗುಡೆ'],
  ['Sardine', 'ಬೂತಾಯಿ'],
  ['Prawns', 'ಸಿಗಡಿ'],
  ['Rohu', 'ರೋಹು'],
  ['Tuna', 'ಟ್ಯೂನಾ'],

  // Anatomy & Cutting terms
  ['Cross-Sectional', 'ಅಡ್ಡ-ಕತ್ತರಿಸಿದ'],
  ['Belly-Arch', 'ಹೊಟ್ಟೆ-ಕಮಾನು'],
  ['Prime Loin', 'ಉತ್ತಮ ಲೋಯಿನ್'],
  ['Mid-Loin', 'ಮಧ್ಯ ಲೋಯಿನ್'],
  ['Lower Loin', 'ಕೆಳ ಲೋಯಿನ್'],
  ['Rear Oval', 'ಹಿಂಭಾಗದ ಅಂಡಾಕಾರ'],
  ['Crisp Medallion', 'ಗರಿಗರಿ ಮೆಡಾಲಿಯನ್'],
  ['Small Medallion', 'ಸಣ್ಣ ಮೆಡಾಲಿಯನ್'],
  ['Solid Ring', 'ದೃಢ ರಿಂಗ್'],
  ['Shoulder', 'ಭುಜದ'],
  ['Collar', 'ಕಾಲರ್'],
  ['Center', 'ಮಧ್ಯ'],
  ['Portions', 'ಭಾಗಗಳು'],
  ['Steaks', 'ಸ್ಟೇಕ್‌ಗಳು'],
  ['Steak', 'ಸ್ಟೇಕ್'],
  ['Slices', 'ತುಂಡುಗಳು'],
  ['Slice', 'ತುಂಡು'],
  ['Fillet', 'ಫಿಲೆಟ್'],
  ['Head', 'ತಲೆ'],
  ['Tail', 'ಬಾಲ'],

  // Common UI words & labels
  ['Quantity:', 'ಪ್ರಮಾಣ:'],
  ['Weighed:', 'ತೂಕ ಮಾಡಿದ್ದು:'],
  ['Cut Type:', 'ಕಟ್ ವಿಧ:'],
  ['Buyer:', 'ಖರೀದಿದಾರ:'],
  ['Rider:', 'ರೈಡರ್:'],
  ['Landmark:', 'ಗುರುತು ಸ್ಥಳ:'],
  ['Notes:', 'ಟಿಪ್ಪಣಿಗಳು:'],
  ['Docs:', 'ದಾಖಲೆಗಳು:'],
  ['Ref:', 'ಉಲ್ಲೇಖ:'],
  ['Prep:', 'ಸಿದ್ಧತೆ:'],
  ['Fresh Weight:', 'ತಾಜಾ ತೂಕ:'],
  ['Detected:', 'ಪತ್ತೆಯಾಗಿದೆ:'],
  ['AI Verified:', 'AI ಪರಿಶೀಲಿತ:'],
  ['Complaint:', 'ದೂರು:'],
  ['Requested:', 'ವಿನಂತಿಸಿದ್ದು:'],
  ['View:', 'ನೋಟ:'],
  ['Price', 'ಬೆಲೆ'],
  ['away', 'ದೂರ'],
  ['picked', 'ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ'],
  ['claimed', 'ಆಯ್ಕೆಯಾಗಿದೆ'],
  ['Est.', 'ಅಂದಾಜು'],
  ['Actual', 'ನಿಜವಾದ'],
  ['Floor', 'ಕನಿಷ್ಠ'],
  ['sections', 'ವಿಭಾಗಗಳು'],
  ['section', 'ವಿಭಾಗ'],
  ['available', 'ಲಭ್ಯವಿದೆ'],
  ['reserved', 'ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ'],
  ['sold', 'ಮಾರಾಟವಾಗಿದೆ'],
  ['catch', 'ಮೀನು'],
  ['big', 'ದೊಡ್ಡ'],
  ['medium', 'ಮಧ್ಯಮ'],
  ['small', 'ಸಣ್ಣ'],
  ['Fisherman', 'ಮೀನುಗಾರ'],
  ['Fresh', 'ತಾಜಾ'],
  ['Live', 'ನೇರ'],
  ['Grade', 'ದರ್ಜೆ'],
  ['Confidence', 'ವಿಶ್ವಾಸಾರ್ಹತೆ'],
  ['Payment', 'ಪಾವತಿ'],
  ['Order', 'ಆರ್ಡರ್'],
  ['Piece', 'ತುಂಡು'],
  ['Pieces', 'ತುಂಡುಗಳು'],
  ['Capture', 'ಸೆರೆಹಿಡಿಯಿರಿ'],
  ['Recording', 'ರೆಕಾರ್ಡಿಂಗ್'],
  ['Wharf', 'ವಾರ್ಫ್'],
  ['Harbour', 'ಬಂದರು'],
  ['Jetty', 'ಜೆಟ್ಟಿ'],
  ['Boat', 'ದೋಣಿ'],
  ['kg', 'ಕೆಜಿ'],
  ['km', 'ಕಿ.ಮೀ'],
  ['cm', 'ಸೆಂ.ಮೀ'],
  ['mm', 'ಮಿ.ಮೀ'],
  ['min', 'ನಿಮಿಷ'],
  ['nm off', 'ನಾಟಿಕಲ್ ಮೈಲಿ ದೂರ'],
];

const GLOSSARY_REGEXES: ReadonlyArray<{ regex: RegExp; replacement: string }> = GLOSSARY_PAIRS.map(
  ([eng, kn]) => {
    const escaped = eng.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const startsWord = /^[A-Za-z0-9]/.test(eng);
    const endsWord = /[A-Za-z0-9]$/.test(eng);
    const pattern = `${startsWord ? '\\b' : ''}${escaped}${endsWord ? '\\b' : ''}`;
    // Keep case-sensitive for very short units like 'kg', 'cm', 'mm', 'km', 'min'
    const flags = eng.length <= 3 ? 'g' : 'gi';
    return { regex: new RegExp(pattern, flags), replacement: kn };
  },
);

function shouldSkipCore(core: string): boolean {
  if (!core) return true;
  // Already contains Kannada script -> idempotent, do not double-translate
  if (/[\u0C80-\u0CFF]/.test(core)) return true;
  // No ASCII Latin letters at all (pure numbers, currency, symbols, punctuation)
  if (!/[A-Za-z]/.test(core)) return true;
  // Emails, URLs, Order codes (FP-MNG-1001), Boat registrations (KA-01-MM-4421), Tx refs
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(core)) return true;
  if (/^https?:\/\//i.test(core)) return true;
  if (/^(FP|TXN|PAY|ORD|KA)-[A-Z0-9-]+$/i.test(core)) return true;
  if (/^[A-Z]{2}-\d{2}-[A-Z]{1,3}-\d+$/i.test(core)) return true;
  // Pure compact numeric tokens like "3D" or "5s" or "12:30 PM"
  if (/^\d+\s*(s|°|%|am|pm)$/i.test(core)) return true;
  if (/^3D$/i.test(core)) return true;
  return false;
}

function translateCoreToKannada(core: string): string {
  if (shouldSkipCore(core)) return core;

  // 1. Exact phrase match (case-sensitive, then case-insensitive)
  const exact = EXACT_KN_PHRASES[core] ?? LOWERCASE_EXACT_MAP[core.toLowerCase()];
  if (exact) return exact;

  // 2. Dynamic interpolated pattern match
  for (const rule of DYNAMIC_KN_RULES) {
    if (rule.pattern.test(core)) {
      return core.replace(rule.pattern, rule.replace);
    }
  }

  // 3. Compound delimiter split (handles "Grade A · Anjal / Surmai", "Bunder Harbour · 1.8 km", etc.)
  for (const sep of [' · ', ' — ', ' | ']) {
    if (core.includes(sep)) {
      const parts = core.split(sep);
      const translatedParts = parts.map((part) => translateTextToKannada(part));
      return translatedParts.join(sep);
    }
  }

  // 4. Compact slash unit suffix like "/kg" or "₹880/kg"
  if (core === '/kg' || core === '/ kg') {
    return core === '/ kg' ? '/ ಕೆಜಿ' : '/ಕೆಜಿ';
  }

  // 5. Ordered glossary replacement fallback
  let result = core;
  for (const { regex, replacement } of GLOSSARY_REGEXES) {
    result = result.replace(regex, replacement);
  }
  return result;
}

/**
 * Pure, deterministic, React-safe text translator from English UI copy to Kannada.
 * Preserves leading/trailing whitespace, numeric values, emails, URLs, and order codes.
 */
export function translateTextToKannada(input: string): string {
  if (!input) return input;
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(input);
  if (!match) return input;
  const [, leading, core, trailing] = match;
  if (!core) return input;
  const translated = translateCoreToKannada(core);
  return `${leading}${translated}${trailing}`;
}
