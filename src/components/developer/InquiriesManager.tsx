import { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { InquiryRecord, InquiryStatus } from '../../types/plot';

interface InquiriesManagerProps {
  inquiries: InquiryRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onUpdateStatus: (id: string, status: InquiryStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_OPTIONS: InquiryStatus[] = ['new', 'contacted', 'scheduled', 'closed'];

export function InquiriesManager({
  inquiries,
  loading,
  onRefresh,
  onUpdateStatus,
  onDelete,
}: InquiriesManagerProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStatusChange = async (id: string, next: InquiryStatus) => {
    setError(null);
    setBusyId(id);
    try {
      await onUpdateStatus(id, next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update inquiry status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setBusyId(id);
    try {
      await onDelete(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-8">
      <div className="flex flex-col gap-3 border-b border-[#E6E2D9] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#181A1F]">
            Private Site-Visit Inquiries ({inquiries.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#575B64]">
            Submitted visitor requests are isolated so only your verified owner Gmail account can read or manage them.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-2.5 text-xs text-[#8C2620]">
          {error}
        </div>
      )}

      {loading && inquiries.length === 0 ? (
        <p className="py-12 text-center text-xs text-[#575B64]">Loading visitor inquiries…</p>
      ) : inquiries.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-[#181A1F]">No inquiries yet</p>
          <p className="mt-1 text-xs text-[#575B64]">
            When visitors submit the Schedule Visit form on the public website, requests appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile inquiry cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-md border border-[#DCD7CD] bg-white p-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#181A1F]">{inq.fullName}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#686C75]">{inq.id}</div>
                  </div>
                  <span className="shrink-0 font-semibold text-[#1B4332]">Plot {inq.plotId}</span>
                </div>
                <div className="mt-2 space-y-0.5 text-[#575B64] break-all">
                  <div>{inq.email}</div>
                  <div className="font-mono tabular-nums">{inq.phone} · {inq.preferredDate}</div>
                </div>
                {inq.notes && <p className="mt-2 border-t border-[#ECE8E0] pt-2 text-[#575B64]">{inq.notes}</p>}
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#ECE8E0] pt-2">
                  <select
                    aria-label={`Status for inquiry ${inq.id}`}
                    value={inq.status ?? 'new'}
                    disabled={busyId === inq.id}
                    onChange={(e) => void handleStatusChange(inq.id, e.target.value as InquiryStatus)}
                    className="rounded-md border border-[#D4CFC5] bg-white px-2 py-1.5 text-xs capitalize text-[#181A1F]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busyId === inq.id}
                    onClick={() => void handleDelete(inq.id)}
                    aria-label={`Delete inquiry ${inq.id}`}
                    className="rounded border border-[#D4CFC5] bg-white p-1.5 text-[#666B73] hover:border-[#C97B76] hover:text-[#A3302A] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#D6D1C7] font-semibold text-[#5A5E67]">
                <th className="py-3 pr-3">Visitor</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">Plot · Visit Date</th>
                <th className="px-3 py-3">Notes</th>
                <th className="px-3 py-3">Status</th>
                <th className="py-3 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D7]">
              {inquiries.map((inq) => (
                <tr key={inq.id} className="align-top">
                  <td className="py-3.5 pr-3">
                    <div className="font-semibold text-[#181A1F]">{inq.fullName}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#686C75]">{inq.id}</div>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="text-[#181A1F]">{inq.email}</div>
                    <div className="mt-0.5 font-mono tabular-nums text-[#575B64]">{inq.phone}</div>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <span className="font-semibold text-[#181A1F]">Plot {inq.plotId}</span>
                    <span aria-hidden="true" className="mx-1.5 text-[#A5A198]">·</span>
                    <span className="font-mono tabular-nums text-[#575B64]">{inq.preferredDate}</span>
                  </td>
                  <td className="max-w-[220px] px-3 py-3.5 text-[#575B64]">
                    {inq.notes || <span className="italic text-[#8C9098]">None</span>}
                  </td>
                  <td className="px-3 py-3.5">
                    <select
                      aria-label={`Status for inquiry ${inq.id}`}
                      value={inq.status ?? 'new'}
                      disabled={busyId === inq.id}
                      onChange={(e) => void handleStatusChange(inq.id, e.target.value as InquiryStatus)}
                      className="rounded-md border border-[#D4CFC5] bg-white px-2 py-1 text-xs capitalize text-[#181A1F]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <button
                      type="button"
                      disabled={busyId === inq.id}
                      onClick={() => void handleDelete(inq.id)}
                      aria-label={`Delete inquiry ${inq.id}`}
                      className="rounded border border-[#D4CFC5] bg-white p-1.5 text-[#666B73] hover:border-[#C97B76] hover:text-[#A3302A] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
