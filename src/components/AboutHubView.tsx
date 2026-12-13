import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Lang, UIStrings } from '../lib/i18n';
import type { SiteSettings } from '../lib/cmsTypes';
import { CatCircleEmblem, InstagramIcon, ThreadsIcon, XSocialIcon } from './BrandMarks';

interface AboutHubViewProps {
  t: UIStrings;
  lang: Lang;
  settings?: SiteSettings | null;
  onNavigate: (tab: 'single' | 'compatibility' | 'master' | 'links') => void;
}

export function AboutHubView({ t, lang, settings, onNavigate }: AboutHubViewProps) {
  const socialLinks: Array<{
    key: string;
    label: string;
    url?: string;
    icon?: React.ReactNode;
  }> = [
    {
      key: 'threads',
      label: 'Threads',
      url: settings?.threadsUrl?.trim(),
      icon: <ThreadsIcon className="w-3.5 h-3.5" />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: settings?.instagramUrl?.trim(),
      icon: <InstagramIcon className="w-3.5 h-3.5" />,
    },
    {
      key: 'x',
      label: 'X',
      url: settings?.xUrl?.trim(),
      icon: <XSocialIcon className="w-3 h-3" />,
    },
    ...(settings?.xiaohongshuUrl?.trim()
      ? [
          {
            key: 'xhs',
            label: lang === 'zh-CN' ? '小红书' : '小紅書',
            url: settings.xiaohongshuUrl.trim(),
          },
        ]
      : []),
    ...(settings?.douyinUrl?.trim()
      ? [
          {
            key: 'douyin',
            label: '抖音',
            url: settings.douyinUrl.trim(),
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Brand Philosophy */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-9 space-y-6">
        <div className="space-y-2 border-b border-[#EDE8DF] pb-5">
          <div className="text-xs font-display tracking-[0.2em] text-[#9A9389]">{t.about.enSub}</div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B]">
            {t.about.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4A463F] leading-relaxed pt-1">{t.about.lead}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.about.pillars.map((p, idx) => (
            <div key={idx} className="space-y-2">
              <div className="text-xs font-mono text-[#B25749]">0{idx + 1}.</div>
              <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">{p.title}</h2>
              <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Linktree / Linksgood Social Funnel Hub Preview */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <CatCircleEmblem className="w-12 h-12" />
          <div className="font-serif text-lg font-semibold text-[#1E1D1B]">{t.brandName}</div>
          <div className="text-xs text-[#6A655D] max-w-md">{t.about.hubDesc}</div>
        </div>

        <div className="space-y-3 max-w-md mx-auto">
          {t.about.links.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (item.action === 'social') {
                  onNavigate('links');
                } else {
                  onNavigate(item.action);
                }
              }}
              className="w-full text-left px-4 py-3.5 rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/60 hover:bg-[#EDE8DF]/80 hover:border-[#B25749]/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#1E1D1B] truncate">{item.title}</div>
                <div className="text-xs text-[#6A655D] truncate mt-0.5">{item.subtitle}</div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#6A655D] shrink-0" />
            </button>
          ))}
        </div>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-2.5 text-xs">
          {socialLinks.map((item) => (
            <a
              key={item.key}
              href={item.url || '#'}
              target={item.url ? '_blank' : undefined}
              rel={item.url ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (!item.url) {
                  e.preventDefault();
                  onNavigate('links');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD9CE] bg-[#F6F3EC]/70 text-[#4A463F] hover:border-[#B25749] hover:text-[#1E1D1B] transition-colors"
            >
              {item.icon}
              <span>{item.label}</span>
              <ArrowUpRight className="w-3 h-3 opacity-60" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
