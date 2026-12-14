import { LanguageCode, translateTextToKannada } from '../shared/i18n';

const SKIP_TEXT_PARENT_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CANVAS',
  'SVG',
  'CODE',
  'PRE',
  'TEXTAREA',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title'] as const;
type TranslatableAttr = (typeof TRANSLATABLE_ATTRS)[number];

const originalTextMap = new WeakMap<Text, string>();
const writtenKnTextMap = new WeakMap<Text, string>();

const originalAttrMap = new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>();
const writtenKnAttrMap = new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>();

let activeObserver: MutationObserver | null = null;
let currentLang: LanguageCode = 'en';
let isApplying = false;
let initialDocumentTitle: string | null = null;

function isInsideNoTranslate(node: Node | null): boolean {
  let curr: Node | null = node;
  while (curr) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const el = curr as Element;
      if (el.getAttribute('data-no-translate') === 'true') {
        return true;
      }
    }
    curr = curr.parentNode;
  }
  return false;
}

function shouldSkipTextNode(textNode: Text): boolean {
  const parent = textNode.parentElement;
  if (!parent) return true;
  if (SKIP_TEXT_PARENT_TAGS.has(parent.tagName)) return true;
  if (isInsideNoTranslate(parent)) return true;
  return false;
}

function translateTextNode(textNode: Text): void {
  if (shouldSkipTextNode(textNode)) return;
  const currentVal = textNode.nodeValue ?? '';
  if (!currentVal.trim()) return;

  const lastWritten = writtenKnTextMap.get(textNode);
  // If React updated this text node to new English source text, refresh our stored original
  if (lastWritten === undefined || currentVal !== lastWritten) {
    originalTextMap.set(textNode, currentVal);
  }

  const source = originalTextMap.get(textNode) ?? currentVal;
  const translated = translateTextToKannada(source);

  if (translated !== currentVal) {
    writtenKnTextMap.set(textNode, translated);
    textNode.nodeValue = translated;
  } else {
    writtenKnTextMap.set(textNode, currentVal);
  }
}

function restoreTextNode(textNode: Text): void {
  const original = originalTextMap.get(textNode);
  if (original === undefined) return;
  const lastWritten = writtenKnTextMap.get(textNode);
  // Only restore if React hasn't replaced the text with something completely new
  if (textNode.nodeValue === lastWritten && textNode.nodeValue !== original) {
    textNode.nodeValue = original;
  }
  writtenKnTextMap.delete(textNode);
}

function translateElementAttrs(el: Element): void {
  if (isInsideNoTranslate(el)) return;

  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;

    const origRecord = originalAttrMap.get(el) ?? {};
    const writtenRecord = writtenKnAttrMap.get(el) ?? {};

    if (writtenRecord[attr] === undefined || val !== writtenRecord[attr]) {
      origRecord[attr] = val;
      originalAttrMap.set(el, origRecord);
    }

    const source = origRecord[attr] ?? val;
    const translated = translateTextToKannada(source);
    if (translated !== val) {
      writtenRecord[attr] = translated;
      writtenKnAttrMap.set(el, writtenRecord);
      el.setAttribute(attr, translated);
    } else {
      writtenRecord[attr] = val;
      writtenKnAttrMap.set(el, writtenRecord);
    }
  }
}

function restoreElementAttrs(el: Element): void {
  const origRecord = originalAttrMap.get(el);
  const writtenRecord = writtenKnAttrMap.get(el);
  if (!origRecord || !writtenRecord) return;

  for (const attr of TRANSLATABLE_ATTRS) {
    const orig = origRecord[attr];
    const written = writtenRecord[attr];
    if (orig !== undefined && el.getAttribute(attr) === written && el.getAttribute(attr) !== orig) {
      el.setAttribute(attr, orig);
    }
    delete writtenRecord[attr];
  }
}

function walkSubtree(root: Node, mode: 'translate' | 'restore'): void {
  if (root.nodeType === Node.TEXT_NODE) {
    if (mode === 'translate') translateTextNode(root as Text);
    else restoreTextNode(root as Text);
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (mode === 'translate') translateElementAttrs(el);
    else restoreElementAttrs(el);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node: Node | null = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (mode === 'translate') translateTextNode(node as Text);
      else restoreTextNode(node as Text);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (el.hasAttribute('placeholder') || el.hasAttribute('title')) {
        if (mode === 'translate') translateElementAttrs(el);
        else restoreElementAttrs(el);
      }
    }
    node = walker.nextNode();
  }
}

/**
 * Applies the selected language ('kn' or 'en') cleanly across the live DOM
 * without inserting, removing, or splitting any DOM nodes (100% React-safe).
 */
export function applyDomLanguage(lang: LanguageCode): void {
  if (typeof document === 'undefined' || !document.body) return;

  currentLang = lang;
  document.documentElement.lang = lang;

  if (initialDocumentTitle === null) {
    initialDocumentTitle = document.title;
  }

  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }

  isApplying = true;
  try {
    if (lang === 'kn') {
      document.title = translateTextToKannada(initialDocumentTitle);
      walkSubtree(document.body, 'translate');
    } else {
      document.title = initialDocumentTitle;
      walkSubtree(document.body, 'restore');
    }
  } finally {
    isApplying = false;
  }

  if (lang === 'kn') {
    activeObserver = new MutationObserver((mutations) => {
      if (isApplying || currentLang !== 'kn') return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            translateTextNode(m.target as Text);
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            translateElementAttrs(m.target as Element);
          } else if (m.type === 'childList') {
            m.addedNodes.forEach((added) => walkSubtree(added, 'translate'));
          }
        }
      } finally {
        isApplying = false;
      }
    });

    activeObserver.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title'],
    });
  }
}

export function disconnectDomLanguageObserver(): void {
  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }
}
