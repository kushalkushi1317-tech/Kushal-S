export type AppLanguage = 'en' | 'kn';
export type LanguageCode = AppLanguage;

const KEY_DICT: Record<AppLanguage, Record<string, string>> = {
  en: {
    'nav.marketplace': 'Marketplace',
    'nav.orders': 'Orders',
    'nav.seller': 'Seller Portal',
    'nav.rider': 'Rider Portal',
    'nav.admin': 'Admin Console',
    'nav.cart': 'Cart',
    'nav.login': 'Sign In',
    'nav.logout': 'Sign Out',
    'hero.headline': 'Fresh Fish. Your Choice. Delivered.',
    'hero.tagline': 'Buy a Piece of the Catch – Fresh, Fair and Transparent.',
    'hero.ctaExplore': 'Explore Fresh Catch',
    'hero.cta3d': 'Try 3D Steak Picker',
    'section.nearby': 'Nearby Fresh Catch in Mangalore',
    'section.popular': 'Popular Fish in Mangalore',
    'section.howItWorks': 'How FISHPICK Works',
  },
  kn: {
    'nav.marketplace': 'ಮಾರುಕಟ್ಟೆ',
    'nav.orders': 'ಆರ್ಡರ್‌ಗಳು',
    'nav.seller': 'ಮಾರಾಟಗಾರ',
    'nav.rider': 'ರೈಡರ್',
    'nav.admin': 'ಆಡಳಿತ',
    'nav.cart': 'ಕಾರ್ಟ್',
    'nav.login': 'ಲಾಗಿನ್',
    'nav.logout': 'ಲಾಗೌಟ್',
    'hero.headline': 'ತಾಜಾ ಮೀನು. ನಿಮ್ಮ ಆಯ್ಕೆ. ಮನೆ ಬಾಗಿಲಿಗೆ.',
    'hero.tagline': 'ತಾಜಾ, ನ್ಯಾಯಯುತ ಮತ್ತು ಪಾರದರ್ಶಕ ಮೀನು ಖರೀದಿ.',
    'hero.ctaExplore': 'ತಾಜಾ ಮೀನು ನೋಡಿ',
    'hero.cta3d': '3D ತುಂಡು ಆಯ್ಕೆ',
    'section.nearby': 'ಮಂಗಳೂರಿನ ಹತ್ತಿರದ ತಾಜಾ ಮೀನು',
    'section.popular': 'ಮಂಗಳೂರಿನ ಜನಪ್ರಿಯ ಮೀನುಗಳು',
    'section.howItWorks': 'FISHPICK ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
  },
};

export function translate(lang: LanguageCode, key: string): string {
  return KEY_DICT[lang]?.[key] ?? KEY_DICT.en[key] ?? key;
}
