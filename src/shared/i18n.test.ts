import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { translate, translateTextToKannada } from './i18n.ts';

const hasKannada = (s: string) => /[\u0C80-\u0CFF]/.test(s);

describe('FISHPICK Kannada Localization Engine', () => {
  it('translates all navbar & key dictionary entries to Kannada', () => {
    assert.equal(translate('kn', 'nav.marketplace'), 'ಮಾರುಕಟ್ಟೆ');
    assert.equal(translate('kn', 'nav.cutting3d'), '3D ಮೀನು ಕತ್ತರಿಸುವಿಕೆ');
    assert.equal(translate('kn', 'nav.customerHub'), 'ಗ್ರಾಹಕ ಕೇಂದ್ರ');
    assert.equal(translate('kn', 'nav.fishermanHub'), 'ಮೀನುಗಾರ ಕೇಂದ್ರ');
    assert.equal(translate('en', 'nav.cutting3d'), '3D Fish Cutting');
  });

  it('translates homepage hero, sections, and footer copy into Kannada', () => {
    const samples = [
      'Buy Exactly the Fish You Want.',
      'Explore Fish',
      'Open Full 3D Cutter',
      'Featured Fresh Catches in Mangalore',
      'How FishPick Works',
      'Customer Testimonials',
      'Mangalore Harbour Contact',
    ];
    for (const sample of samples) {
      const out = translateTextToKannada(sample);
      assert.ok(hasKannada(out), `Expected Kannada output for "${sample}", got "${out}"`);
      assert.notEqual(out, sample);
    }
  });

  it('translates dynamic interpolated UI strings across 3D studio, marketplace, and dashboards', () => {
    assert.equal(translateTextToKannada('Section 03'), 'ವಿಭಾಗ 03');
    assert.equal(
      translateTextToKannada('Inspect Section 06 in Enlarged 3D'),
      'ವಿಭಾಗ 06 ಅನ್ನು ದೊಡ್ಡ 3D ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ',
    );
    assert.equal(
      translateTextToKannada('Add Section 04 to Cart'),
      'ವಿಭಾಗ 04 ಅನ್ನು ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    );
    assert.equal(
      translateTextToKannada('All 10 Cross-Sectional Steaks (Head → Tail)'),
      'ಎಲ್ಲಾ 10 ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ಸ್ಟೇಕ್‌ಗಳು (ತಲೆ → ಬಾಲ)',
    );
    assert.equal(
      translateTextToKannada('Caught 2 hours ago'),
      '2 ಗಂಟೆಗಳ ಹಿಂದೆ ಹಿಡಿದದ್ದು',
    );
    assert.equal(
      translateTextToKannada('Grade A · Anjal / Surmai'),
      'ದರ್ಜೆ A · ಅಂಜಲ್ / ಸುರ್ಮೈ',
    );
    assert.equal(
      translateTextToKannada('Bunder Harbour · 1.8 km away'),
      'ಬಂದರು ಹಾರ್ಬರ್ · 1.8 ಕಿ.ಮೀ ದೂರ',
    );
    assert.equal(translateTextToKannada('8/10 open'), '8/10 ಲಭ್ಯ');
    assert.equal(translateTextToKannada('~83 mm'), '~83 ಮಿ.ಮೀ');
    assert.equal(translateTextToKannada('184 min'), '184 ನಿಮಿಷ');
    assert.equal(
      translateTextToKannada('Section Price (₹1,046/kg)'),
      'ವಿಭಾಗದ ಬೆಲೆ (₹1,046/ಕೆಜಿ)',
    );
    assert.equal(
      translateTextToKannada('Pay ₹1,240 (Test Mode) & Place Order'),
      '₹1,240 ಪಾವತಿಸಿ (ಪರೀಕ್ಷಾ ಮೋಡ್) ಮತ್ತು ಆರ್ಡರ್ ಮಾಡಿ',
    );
    assert.equal(
      translateTextToKannada('Your Seafood Cart (2)'),
      'ನಿಮ್ಮ ಮೀನು ಕಾರ್ಟ್ (2)',
    );
  });

  it('preserves emails, URLs, order codes, currency numbers, and surrounding whitespace', () => {
    assert.equal(translateTextToKannada('buyer@fishpick.in'), 'buyer@fishpick.in');
    assert.equal(translateTextToKannada('https://example.com/fish.glb'), 'https://example.com/fish.glb');
    assert.equal(translateTextToKannada('FP-MNG-1001'), 'FP-MNG-1001');
    assert.equal(translateTextToKannada('₹1,250'), '₹1,250');
    assert.equal(translateTextToKannada('  Explore Fish  '), '  ಮೀನುಗಳನ್ನು ನೋಡಿ  ');
  });

  it('translates React-split JSX text fragments cleanly without English leaks', () => {
    assert.equal(translateTextToKannada('Up to '), 'ಗರಿಷ್ಠ ');
    assert.equal(translateTextToKannada(' picked'), ' ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ');
    assert.equal(translateTextToKannada(' km away'), ' ಕಿ.ಮೀ ದೂರ');
    assert.equal(translateTextToKannada('Section Price ('), 'ವಿಭಾಗದ ಬೆಲೆ (');
    assert.equal(translateTextToKannada('/kg)'), '/ಕೆಜಿ)');
    assert.equal(translateTextToKannada(' Cross-Sectional '), ' ಅಡ್ಡ-ಕತ್ತರಿಸಿದ ');
    assert.equal(translateTextToKannada(' · View: '), ' · ನೋಟ: ');
    assert.equal(translateTextToKannada('seer'), 'ಸೀರ್');
  });

  it('is idempotent on strings already in Kannada', () => {
    const kn = 'ನಿಮಗೆ ಬೇಕಾದ ಮೀನನ್ನೇ ನಿಖರವಾಗಿ ಖರೀದಿಸಿ.';
    assert.equal(translateTextToKannada(kn), kn);
  });
});
