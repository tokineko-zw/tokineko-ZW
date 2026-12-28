import React from 'react';
import type { Lang } from '../lib/i18n';

export function LineServiceNote({lang}: {lang: Lang}) {
  return <p className="text-xs leading-relaxed">
    {lang === 'ja-JP'
      ? '個別相談は自動レポートとは別料金です。お支払い前に、LINEで相談内容に応じた料金・回答方法・お届け予定日をご確認ください。'
      : lang === 'zh-TW'
      ? '人工諮詢另計，網站報告價格不適用。請先在 LINE 說明想問的事，確認報價、回覆形式和預計交付日期後再付款。'
      : '人工咨询单独计费，网站报告价格不适用。请先在 LINE 说明想问的事，确认报价、回复形式和预计交付日期后再付款。'}
  </p>;
}
