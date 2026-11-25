import React from 'react';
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

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error) {
    console.error('UmidjonAi ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#111317] text-[#f1f5f9] font-sans">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#171a21] p-6 space-y-4 shadow-2xl">
            <h1 className="text-lg font-semibold tracking-tight">UmidjonAi</h1>
            <p className="text-xs text-[#94a3b8] leading-relaxed">
              {this.state.errorMsg}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-white text-[#0f172a] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
