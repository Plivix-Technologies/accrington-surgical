import { createRoot } from 'react-dom/client';
import App, { getInitialViewFromUrl } from './App.tsx';
import { loadStore } from './lib/loadStore.ts';
import { preloadCommonViews, preloadView } from './lib/lazyViews.tsx';
import { startPressFeedback } from './lib/pressFeedback.ts';
import './index.css';

startPressFeedback();

// The server already sent this page's text. Keep it on screen until the products
// and the page's code are here, so visitors never see an empty placeholder first.
const ready = Promise.all([loadStore(), preloadView(getInitialViewFromUrl().name)])
  .then(([store]) => store)
  .catch(() => null);
const patience = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));

Promise.race([ready, patience]).then((store) => {
  createRoot(document.getElementById('root')!).render(<App initialStore={store} />);
  preloadCommonViews();
});
