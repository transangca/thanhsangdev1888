import React, { useEffect, useMemo, useState } from 'react';
import {
  OctagonAlert,
  CheckCircle2,
  SlidersHorizontal,
  Search,
  RotateCcw,
  Save,
  X,
  RefreshCw,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  PortalRecord,
  PortalRating,
  RATING_OPTIONS,
  formatVietnameseDateTime,
  getRatingToneClass,
} from '../data/portals';
import { CountryFlag } from './CountryFlag';

interface PortalStatusManagerProps {
  portals: PortalRecord[];
  sessionToken: string | null;
  isOwner: boolean;
  canEdit?: boolean;
  workspaceTokenId?: string | null;
  workspaceLabel?: string;
  onPortalsChange: (nextPortals: PortalRecord[]) => void;
  onRefresh: () => void;
  onUnauthorized: () => void;
  onNotify: (message: string) => void;
}

type StatusFilter = 'all' | 'flagged' | 'ok';

export const PortalStatusManager: React.FC<PortalStatusManagerProps> = ({
  portals,
  sessionToken,
  isOwner,
  canEdit,
  workspaceTokenId,
  workspaceLabel,
  onPortalsChange,
  onRefresh,
  onUnauthorized,
  onNotify,
}) => {
  const allowEdit = canEdit ?? isOwner;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draftRating, setDraftRating] = useState<PortalRating>('Trung bình');
  const [draftRate, setDraftRate] = useState('');
  const [draftScore, setDraftScore] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftFlagged, setDraftFlagged] = useState(false);
  const [draftReason, setDraftReason] = useState('');

  // Biểu mẫu thêm cổng mới
  const [showAddForm, setShowAddForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCountry, setNewCountry] = useState('Việt Nam');
  const [newYears, setNewYears] = useState('');
  const [newRating, setNewRating] = useState<PortalRating>('Trung bình');
  const [newRate, setNewRate] = useState('70');
  const [newScore, setNewScore] = useState('7');
  const [newNote, setNewNote] = useState('');

  const flaggedCount = useMemo(
    () => portals.filter((p) => Boolean(p.flagged)).length,
    [portals]
  );

  const filteredPortals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return portals
      .filter((p) => {
        if (filter === 'flagged' && !p.flagged) return false;
        if (filter === 'ok' && p.flagged) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q) ||
          p.note.toLowerCase().includes(q) ||
          (p.flagReason || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.flagged) !== Boolean(b.flagged)) return a.flagged ? -1 : 1;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [portals, search, filter]);

  useEffect(() => {
    setEditingId(null);
    setShowAddForm(false);
    setConfirmResetAll(false);
    setConfirmDeleteId(null);
    setError(null);
  }, [workspaceTokenId]);

  const buildHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    if (workspaceTokenId) headers['X-Workspace-Token'] = workspaceTokenId;
    return headers;
  };

  const openEditor = (portal: PortalRecord) => {
    if (editingId === portal.id) {
      setEditingId(null);
      return;
    }
    setError(null);
    setEditingId(portal.id);
    setDraftRating(portal.rating);
    setDraftRate(portal.rate.replace(/%$/, '').trim());
    setDraftScore(portal.score);
    setDraftNote(portal.note);
    setDraftFlagged(Boolean(portal.flagged));
    setDraftReason(portal.flagReason || '');
  };

  const handleToggleFlag = async (portal: PortalRecord) => {
    const nextFlagged = !portal.flagged;
    setSavingId(portal.id);
    setError(null);
    try {
      const res = await fetch(`/api/portals/${encodeURIComponent(portal.id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          flagged: nextFlagged,
          ...(nextFlagged ? {} : { flagReason: '' }),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể cập nhật trạng thái cổng.');
        return;
      }
      onPortalsChange(data.portals);
      if (editingId === portal.id) {
        setDraftFlagged(nextFlagged);
        if (!nextFlagged) setDraftReason('');
      }
      onNotify(
        nextFlagged
          ? `Đã báo cổng ${portal.name.toUpperCase()} là Không OK trong cấu hình riêng này.`
          : `Đã chuyển cổng ${portal.name.toUpperCase()} về trạng thái OK.`
      );
    } catch {
      setError('Lỗi kết nối máy chủ khi cập nhật cổng.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent, portal: PortalRecord) => {
    e.preventDefault();
    setSavingId(portal.id);
    setError(null);
    try {
      const res = await fetch(`/api/portals/${encodeURIComponent(portal.id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          rating: draftRating,
          rate: draftRate.trim(),
          score: draftScore.trim(),
          note: draftNote.trim(),
          flagged: draftFlagged,
          flagReason: draftFlagged ? draftReason.trim() : '',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể lưu thay đổi cổng.');
        return;
      }
      onPortalsChange(data.portals);
      setEditingId(null);
      onNotify(`Đã lưu cập nhật riêng cho cổng ${portal.name.toUpperCase()}.`);
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu chỉnh sửa.');
    } finally {
      setSavingId(null);
    }
  };

  const handleResetOne = async (portal: PortalRecord) => {
    setSavingId(portal.id);
    setError(null);
    try {
      const res = await fetch(`/api/portals/${encodeURIComponent(portal.id)}/reset`, {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể khôi phục cổng về mặc định.');
        return;
      }
      onPortalsChange(data.portals);
      setEditingId(null);
      onNotify(`Đã khôi phục cổng ${portal.name.toUpperCase()} về dữ liệu gốc.`);
    } catch {
      setError('Lỗi kết nối máy chủ khi khôi phục.');
    } finally {
      setSavingId(null);
    }
  };

  const handleCreatePortal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setError('Vui lòng nhập tên hoặc mã cổng mới.');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/portals', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          name: trimmedName,
          country: newCountry.trim(),
          years: newYears.trim(),
          rating: newRating,
          rate: newRate.trim(),
          score: newScore.trim(),
          note: newNote.trim(),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portal?: PortalRecord;
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể thêm cổng mới.');
        return;
      }
      onPortalsChange(data.portals);
      setNewName('');
      setNewCountry('Việt Nam');
      setNewYears('');
      setNewRating('Trung bình');
      setNewRate('70');
      setNewScore('7');
      setNewNote('');
      setShowAddForm(false);
      onNotify(
        `Đã thêm cổng ${trimmedName.toUpperCase()} vào danh sách riêng của phiên này.`
      );
    } catch {
      setError('Lỗi kết nối máy chủ khi thêm cổng mới.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePortal = async (portal: PortalRecord) => {
    setSavingId(portal.id);
    setError(null);
    try {
      const res = await fetch(`/api/portals/${encodeURIComponent(portal.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể xóa cổng tùy chỉnh.');
        return;
      }
      onPortalsChange(data.portals);
      setConfirmDeleteId(null);
      setEditingId(null);
      onNotify(`Đã xóa cổng ${portal.name.toUpperCase()} khỏi danh sách riêng.`);
    } catch {
      setError('Lỗi kết nối máy chủ khi xóa cổng.');
    } finally {
      setSavingId(null);
    }
  };

  const handleResetAll = async () => {
    setSavingId('__all__');
    setError(null);
    try {
      const res = await fetch('/api/portals/reset-all', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        portals?: PortalRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.portals)) {
        setError(data.error || 'Không thể khôi phục toàn bộ cổng.');
        return;
      }
      onPortalsChange(data.portals);
      setConfirmResetAll(false);
      setEditingId(null);
      onNotify('Đã khôi phục tất cả cổng về dữ liệu mặc định ban đầu.');
    } catch {
      setError('Lỗi kết nối máy chủ khi khôi phục toàn bộ.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="bg-[var(--surface-panel)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
      {/* Tiêu đề */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <OctagonAlert className="w-4 h-4 text-[var(--tone-bad)] mt-1 shrink-0" />
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Chỉnh sửa &amp; thêm cổng riêng
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {workspaceTokenId
                ? `Đang chỉnh danh sách cổng riêng cho token "${workspaceLabel || workspaceTokenId}" — không đồng bộ sang Admin hoặc token khác.`
                : isOwner
                  ? 'Thay đổi và cổng bạn thêm chỉ áp dụng cho phiên quản trị của bạn. Mỗi token chia sẻ có danh sách cổng riêng biệt.'
                  : 'Toàn bộ cổng bạn thêm, sửa hoặc đánh dấu Không OK đều lưu riêng cho token này — không ảnh hưởng tới Admin hoặc token khác.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAddForm((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              showAddForm
                ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                : 'bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105'
            }`}
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Đóng biểu mẫu</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm cổng mới</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đồng bộ</span>
          </button>

          {allowEdit && portals.some((p) => p.updatedAt && !p.isCustom) && (
            confirmResetAll ? (
              <span className="inline-flex items-center gap-2 text-[12px]">
                <button
                  type="button"
                  disabled={savingId === '__all__'}
                  onClick={() => void handleResetAll()}
                  className="font-semibold text-[var(--tone-bad)] hover:underline whitespace-nowrap"
                >
                  Xác nhận đặt lại
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Hủy
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--tone-bad-soft)] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại gốc</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Biểu mẫu thêm cổng mới */}
      {showAddForm && (
        <form
          onSubmit={(e) => void handleCreatePortal(e)}
          className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Thêm cổng thông tin mới
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">
              Lưu riêng cho phiên token hiện tại
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Tên / mã cổng *
              </span>
              <input
                type="text"
                required
                maxLength={40}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ví dụ: new88"
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Quốc gia
              </span>
              <input
                type="text"
                list="portal-country-list"
                maxLength={60}
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                placeholder="Việt Nam, Philippines..."
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
              <datalist id="portal-country-list">
                <option value="Việt Nam" />
                <option value="Philippines" />
                <option value="Đài Loan" />
                <option value="Campuchia" />
                <option value="Malta" />
                <option value="Anh Quốc" />
                <option value="Singapore" />
                <option value="Thái Lan" />
                <option value="Curacao" />
                <option value="Quốc tế" />
              </datalist>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Thâm niên hoạt động
              </span>
              <input
                type="text"
                maxLength={30}
                value={newYears}
                onChange={(e) => setNewYears(e.target.value)}
                placeholder="Ví dụ: 3 năm (mặc định: Mới ra mắt)"
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Mức đánh giá
              </span>
              <select
                value={newRating}
                onChange={(e) => setNewRating(e.target.value as PortalRating)}
                className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
              >
                {RATING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Tỷ lệ (%)
              </span>
              <input
                type="text"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
                placeholder="0 - 100"
                className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Điểm (0 - 10)
              </span>
              <input
                type="text"
                value={newScore}
                onChange={(e) => setNewScore(e.target.value)}
                placeholder="0 - 10"
                className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Ghi chú hiển thị
            </span>
            <input
              type="text"
              maxLength={240}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Để trống sẽ tự điền theo mức đánh giá..."
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creating ? 'Đang thêm...' : 'Thêm vào danh sách'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Bộ lọc và tìm kiếm */}
      <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã cổng, quốc gia, lý do..."
            className="w-full h-9 pl-8 pr-3 rounded-lg text-[13px] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
              filter === 'all'
                ? 'bg-[var(--surface-subtle)] border-[var(--accent-gold)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tất cả ({portals.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('flagged')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
              filter === 'flagged'
                ? 'bg-[var(--tone-bad-soft)] border-[var(--tone-bad-border)] text-[var(--tone-bad)]'
                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--tone-bad)]'
            }`}
          >
            Không OK ({flaggedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ok')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
              filter === 'ok'
                ? 'bg-[var(--tone-good-soft)] border-[var(--border-hairline)] text-[var(--tone-good)]'
                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--tone-good)]'
            }`}
          >
            Bình thường ({portals.length - flaggedCount})
          </button>
        </div>
      </div>

      {error && (
        <div className="px-5 sm:px-6 py-2.5 bg-[var(--tone-bad-soft)] border-b border-[var(--tone-bad-border)] text-[12px] font-medium text-[var(--tone-bad)]">
          {error}
        </div>
      )}

      {/* Danh sách cổng */}
      <div className="divide-y divide-[var(--border-hairline)] max-h-[540px] overflow-y-auto">
        {filteredPortals.length === 0 ? (
          <div className="px-6 py-8 text-center text-[13px] text-[var(--text-muted)]">
            Không có cổng nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          filteredPortals.map((portal) => {
            const isEditing = editingId === portal.id;
            const isSaving = savingId === portal.id;
            const isFlagged = Boolean(portal.flagged);

            return (
              <div
                key={portal.id}
                className={isFlagged ? 'bg-[var(--tone-bad-soft)]/35' : ''}
              >
                <div className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <CountryFlag country={portal.country} size="sm" />
                      <span className="font-display text-[14px] font-bold text-[var(--accent-gold)] uppercase">
                        {portal.name}
                      </span>
                      <span className={`text-[12px] font-semibold ${getRatingToneClass(portal.rating)}`}>
                        {portal.rating}
                      </span>
                      <span className="font-mono-num text-[12px] text-[var(--text-secondary)]">
                        {portal.rate} · {portal.score}/10
                      </span>
                      {portal.isCustom && (
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          · Tự thêm
                        </span>
                      )}
                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--tone-bad)]">
                          <OctagonAlert className="w-3.5 h-3.5" />
                          <span>Không OK</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[12px] text-[var(--text-secondary)] truncate">
                      {isFlagged && portal.flagReason ? (
                        <span className="text-[var(--tone-bad)] font-medium">
                          Lý do: {portal.flagReason}
                        </span>
                      ) : (
                        portal.note
                      )}
                    </p>

                    {portal.updatedAt && (
                      <p className="text-[11px] text-[var(--text-muted)] font-mono-num">
                        Cập nhật: {formatVietnameseDateTime(new Date(portal.updatedAt).toISOString())}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleToggleFlag(portal)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors whitespace-nowrap disabled:opacity-60 ${
                        isFlagged
                          ? 'bg-[var(--tone-bad)] border-[var(--tone-bad)] text-white hover:brightness-110'
                          : 'border-[var(--tone-bad-border)] text-[var(--tone-bad)] hover:bg-[var(--tone-bad-soft)]'
                      }`}
                    >
                      {isFlagged ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Chuyển về OK</span>
                        </>
                      ) : (
                        <>
                          <OctagonAlert className="w-3.5 h-3.5" />
                          <span>Báo Không OK</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditor(portal)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap"
                    >
                      {isEditing ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          <span>Đóng</span>
                        </>
                      ) : (
                        <>
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Chỉnh sửa</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Biểu mẫu chỉnh sửa chi tiết */}
                {isEditing && (
                  <form
                    onSubmit={(e) => void handleSaveEdit(e, portal)}
                    className="px-5 sm:px-6 pb-4 pt-3 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                          Mức đánh giá
                        </span>
                        <select
                          value={draftRating}
                          onChange={(e) => setDraftRating(e.target.value as PortalRating)}
                          className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                        >
                          {RATING_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                          Tỷ lệ (%)
                        </span>
                        <input
                          type="text"
                          value={draftRate}
                          onChange={(e) => setDraftRate(e.target.value)}
                          placeholder="0 - 100"
                          className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                          Điểm (0 - 10)
                        </span>
                        <input
                          type="text"
                          value={draftScore}
                          onChange={(e) => setDraftScore(e.target.value)}
                          placeholder="0 - 10"
                          className="w-full h-9 px-3 rounded-lg text-[13px] font-mono-num bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        Ghi chú chung
                      </span>
                      <input
                        type="text"
                        maxLength={240}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                      />
                    </label>

                    <div className="space-y-2">
                      <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={draftFlagged}
                          onChange={(e) => setDraftFlagged(e.target.checked)}
                          className="w-4 h-4 accent-[var(--tone-bad)]"
                        />
                        <span>Đánh dấu cổng này là <strong className="text-[var(--tone-bad)]">Không OK</strong> (cảnh báo nổi bật cho tất cả mọi người)</span>
                      </label>

                      {draftFlagged && (
                        <input
                          type="text"
                          maxLength={200}
                          value={draftReason}
                          onChange={(e) => setDraftReason(e.target.value)}
                          placeholder="Lý do Không OK (ví dụ: rút chậm, khóa tài khoản, lỗi cổng...)"
                          className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--surface-panel)] border border-[var(--tone-bad-border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--tone-bad)]"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div>
                        {portal.isCustom ? (
                          confirmDeleteId === portal.id ? (
                            <span className="inline-flex items-center gap-2 text-[12px]">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleDeletePortal(portal)}
                                className="font-semibold text-[var(--tone-bad)] hover:underline whitespace-nowrap"
                              >
                                Xác nhận xóa cổng
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              >
                                Hủy
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => setConfirmDeleteId(portal.id)}
                              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa cổng này</span>
                            </button>
                          )
                        ) : (
                          portal.updatedAt && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleResetOne(portal)}
                              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--tone-bad)] transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Khôi phục mặc định</span>
                            </button>
                          )
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3.5 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--accent-gold)] text-[var(--accent-gold-fg)] hover:brightness-105 disabled:opacity-60 transition-[filter]"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
