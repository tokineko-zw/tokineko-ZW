import React from 'react';
import { Check, Clock, Coins, Gift, HeartHandshake, RefreshCw, ShieldAlert, Users, X } from 'lucide-react';

export interface AdminMemberRow {
  id: string;
  email: string | null;
  displayName: string;
  provider: string;
  createdAt: string;
  lastLoginAt: string;
  referralCode: string;
  referralStatus: 'none' | 'pending' | 'qualified' | 'rejected';
  referralRejectReason: string | null;
  invited: number;
  qualified: number;
  rewards: { code: string; issuedAt: string }[];
  payoutMethod?: string | null;
  payoutAccount?: string | null;
  rebateCount?: number;
}

export interface AdminRebateRow {
  id: string;
  referrerId: string;
  referrerCode: string;
  referrerName: string;
  referrerEmail: string | null;
  payoutMethod: string | null;
  payoutAccount: string | null;
  source: 'unlock_code' | 'booking';
  maskedRef: string;
  inviteeLabel: string;
  ratePct: number;
  rewardNote: string;
  status: 'pending' | 'withdraw_requested' | 'settled' | 'cancelled';
  createdAt: string;
  settledAt: string | null;
}

export interface AdminMembersData {
  totals: {
    members: number;
    qualifiedReferrals: number;
    rejectedReferrals: number;
    rewardsIssued: number;
    invites: number;
    inviteCompletions: number;
    savedCharts7d?: number;
    rebatesTotal?: number;
    rebatesPending?: number;
    rebatesSettled?: number;
  };
  members: AdminMemberRow[];
  rebates?: AdminRebateRow[];
}

interface MembersAdminPanelProps {
  data: AdminMembersData | null;
  loading: boolean;
  onRefresh: () => void;
  onUpdateRebateStatus?: (id: string, status: 'settled' | 'cancelled' | 'pending') => Promise<void>;
}

export function MembersAdminPanel({
  data,
  loading,
  onRefresh,
  onUpdateRebateStatus,
}: MembersAdminPanelProps) {
  const [savingIds, setSavingIds] = React.useState<string[]>([]);
  const updateRebate = async (id: string, status: 'settled' | 'cancelled') => {
    if (!onUpdateRebateStatus || savingIds.includes(id)) return;
    setSavingIds(ids => [...ids, id]);
    try {
      await onUpdateRebateStatus(id, status);
    } catch {
      window.alert('返佣狀態更新失敗，請重新整理確認後再試');
    } finally {
      setSavingIds(ids => ids.filter(item => item !== id));
    }
  };
  const totals = data?.totals || {
    members: 0,
    qualifiedReferrals: 0,
    rejectedReferrals: 0,
    rewardsIssued: 0,
    invites: 0,
    inviteCompletions: 0,
    savedCharts7d: 0,
    rebatesTotal: 0,
    rebatesPending: 0,
    rebatesSettled: 0,
  };
  const rows = data?.members || [];
  const rebates = data?.rebates || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            會員系統 · 7日命盤留存 · 手相裂變與大師詳批返利
          </h2>
          <p className="text-xs text-[#6A655D]">
            統一管理註冊會員、邀請滿 2 人免費手相碼、雙人合盤邀請，以及受邀好友解鎖《大師詳批》的推廣返利結算。
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-xs text-[#1E1D1B] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>重新整理</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-4 space-y-1">
          <div className="text-[11px] text-[#6A655D] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1E1D1B]" />
            <span>註冊會員總數</span>
          </div>
          <div className="font-mono text-2xl font-semibold text-[#1E1D1B]">{totals.members}</div>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-4 space-y-1">
          <div className="text-[11px] text-[#6A655D] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#8C7A62]" />
            <span>7日內留存命盤</span>
          </div>
          <div className="font-mono text-2xl font-semibold text-[#1E1D1B]">{totals.savedCharts7d ?? 0}</div>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-4 space-y-1">
          <div className="text-[11px] text-[#6A655D] flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-[#2E7D5B]" />
            <span>有效裂變 / 免費手相碼</span>
          </div>
          <div className="font-mono text-2xl font-semibold text-[#2E6B49]">
            {totals.qualifiedReferrals} <span className="text-sm text-[#8C847A]">/ {totals.rewardsIssued}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-4 space-y-1">
          <div className="text-[11px] text-[#6A655D] flex items-center gap-1.5">
            <HeartHandshake className="w-3.5 h-3.5 text-[#B25749]" />
            <span>合盤邀請 / 完成數</span>
          </div>
          <div className="font-mono text-2xl font-semibold text-[#B25749]">
            {totals.invites} <span className="text-sm text-[#8C847A]">/ {totals.inviteCompletions}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-4 space-y-1 col-span-2 lg:col-span-1">
          <div className="text-[11px] text-[#6A655D] flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-[#9A5B25]" />
            <span>大師返利 (待結/已發)</span>
          </div>
          <div className="font-mono text-2xl font-semibold text-[#9A5B25]">
            {totals.rebatesPending ?? 0} <span className="text-sm text-[#2E6B49]">/ {totals.rebatesSettled ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Master Unlock Affiliate Rebates Settlement Table */}
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF4EA] border-b border-[#EDE2CF] flex items-center justify-between">
          <div className="text-xs font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#B25749]" />
            <span>大師詳批邀請返利結算單（好友使用解鎖碼或預約成單自動記錄）</span>
          </div>
          <span className="text-[11px] text-[#7A6A55]">
            防刷已攔截：{totals.rejectedReferrals} 次
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F3EC] border-b border-[#EDE8DF] text-[#6A655D]">
              <tr>
                <th className="py-2.5 px-4 font-medium">推廣會員（邀請碼）</th>
                <th className="py-2.5 px-3 font-medium">會員收款帳號</th>
                <th className="py-2.5 px-3 font-medium">觸發來源 / 受邀人</th>
                <th className="py-2.5 px-3 font-medium">返利說明</th>
                <th className="py-2.5 px-3 font-medium">狀態</th>
                <th className="py-2.5 px-4 font-medium">結算操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {rebates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#8C847A]">
                    尚無大師詳批推廣返利紀錄
                  </td>
                </tr>
              ) : (
                rebates.map((rb) => (
                  <tr key={rb.id} className="hover:bg-[#F6F3EC]/50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1E1D1B]">{rb.referrerName}</div>
                      <div className="text-[11px] font-mono text-[#B25749]">{rb.referrerCode}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#3F3C36]">
                      {rb.payoutAccount ? `${(rb.payoutMethod || '').toUpperCase()}: ${rb.payoutAccount}` : '未填寫'}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-[11px] text-[#1E1D1B]">{rb.maskedRef}</div>
                      <div className="text-[11px] text-[#6A655D]">{rb.inviteeLabel} · {rb.createdAt.slice(0, 10)}</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-[#4A463F]">{rb.rewardNote}</td>
                    <td className="py-3 px-3 text-[11px]">
                      {rb.status === 'settled' && <span className="text-[#2E6B49] font-medium">已結算發放</span>}
                      {rb.status === 'withdraw_requested' && <span className="text-[#B25749] font-semibold">申請提領中</span>}
                      {rb.status === 'pending' && <span className="text-[#8C6A32]">待結算</span>}
                      {rb.status === 'cancelled' && <span className="text-[#9A9389]">已取消</span>}
                    </td>
                    <td className="py-3 px-4">
                      {onUpdateRebateStatus && rb.status !== 'settled' && rb.status !== 'cancelled' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingIds.includes(rb.id)}
                            onClick={() => void updateRebate(rb.id, 'settled')}
                            className="h-7 px-2.5 rounded-lg bg-[#2E6B49] hover:bg-[#235338] text-white text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>已發放</span>
                          </button>
                          <button
                            type="button"
                            disabled={savingIds.includes(rb.id)}
                            onClick={() => void updateRebate(rb.id, 'cancelled')}
                            className="h-7 px-2 rounded-lg border border-[#DFD9CE] text-[#8C847A] hover:text-[#B25749] text-[11px] inline-flex items-center cursor-pointer"
                            title="取消此筆返利"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#9A9389] font-mono">
                          {rb.settledAt ? rb.settledAt.slice(0, 10) : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Table */}
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F3EC] border-b border-[#EDE8DF] text-[#6A655D]">
              <tr>
                <th className="py-3 px-4 font-medium">會員 / 信箱</th>
                <th className="py-3 px-3 font-medium">邀請碼</th>
                <th className="py-3 px-3 font-medium">手相已邀/達標</th>
                <th className="py-3 px-3 font-medium">免費手相碼</th>
                <th className="py-3 px-3 font-medium">大師返利單數</th>
                <th className="py-3 px-3 font-medium">收款帳號</th>
                <th className="py-3 px-4 font-medium">來源狀態</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#8C847A]">
                    尚無會員註冊紀錄
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F6F3EC]/50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1E1D1B]">{m.displayName}</div>
                      <div className="text-[11px] text-[#6A655D] font-mono">
                        {m.email || m.provider.toUpperCase()} · {m.createdAt.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#B25749]">{m.referralCode}</td>
                    <td className="py-3 px-3 font-mono">
                      {m.invited} / <span className="text-[#2E6B49] font-semibold">{m.qualified}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px]">
                      {m.rewards.length > 0 ? m.rewards.map((r) => r.code).join(', ') : '—'}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#9A5B25]">
                      {m.rebateCount ?? 0}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#4A463F]">
                      {m.payoutAccount ? `${(m.payoutMethod || '').toUpperCase()}: ${m.payoutAccount}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      {m.referralStatus === 'qualified' && <span className="text-[#2E6B49]">受邀已達標</span>}
                      {m.referralStatus === 'pending' && <span className="text-[#8C6A32]">受邀待排盤</span>}
                      {m.referralStatus === 'rejected' && (
                        <span className="text-[#B25749] inline-flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          攔截 ({m.referralRejectReason})
                        </span>
                      )}
                      {m.referralStatus === 'none' && <span className="text-[#9A9389]">自然註冊</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
