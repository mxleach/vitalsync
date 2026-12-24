import { useEffect } from 'react';

// Uses its own attribute, since a page hosting the app may manage data-theme itself.
export function useTheme(theme) {
  useEffect(() => {
    document.documentElement.dataset.appTheme = theme;
    // Match the phone's status bar to the page.
    const { backgroundColor } = getComputedStyle(document.body);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', backgroundColor);
  }, [theme]);
}
