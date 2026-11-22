import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Resolve canonical and OpenGraph URLs dynamically in SPA mode
const currentUrl = window.location.origin + window.location.pathname;
const ogImageUrl = `${window.location.origin}/og-cover.jpg`;

const canonical = document.getElementById('canonical-link') as HTMLLinkElement | null;
if (canonical && (canonical.getAttribute('href') === '__APP_URL__' || !canonical.getAttribute('href'))) {
  canonical.href = currentUrl;
}

const ogUrl = document.getElementById('og-url-meta') as HTMLMetaElement | null;
if (ogUrl && (ogUrl.content === '__APP_URL__' || !ogUrl.content)) {
  ogUrl.content = currentUrl;
}

const ogImage = document.getElementById('og-image-meta') as HTMLMetaElement | null;
if (ogImage && (ogImage.content === '__OG_IMAGE_URL__' || !ogImage.content)) {
  ogImage.content = ogImageUrl;
}

const twitterImage = document.getElementById('twitter-image-meta') as HTMLMetaElement | null;
if (twitterImage && (twitterImage.content === '__OG_IMAGE_URL__' || !twitterImage.content)) {
  twitterImage.content = ogImageUrl;
}

createRoot(document.getElementById('root')!).render(<App />);
