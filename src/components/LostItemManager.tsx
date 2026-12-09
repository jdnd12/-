import { useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  LogIn,
  PackagePlus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  LOST_ITEM_CONSTRAINTS,
  type LostItem,
  type LostItemStatus,
} from '../types/lostItem';

interface LostItemManagerProps {
  user: User | null;
  authReady: boolean;
  items: LostItem[];
  loading: boolean;
  onSignIn: () => Promise<void>;
  onRegisterItem: (input: {
    itemName: string;
    category: string;
    foundLocation: string;
  }) => Promise<void>;
  onMarkReturned: (itemId: string) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}

type StatusFilter = '전체' | LostItemStatus;

const CATEGORY_SUGGESTIONS = [
  '전자기기',
  '지갑/카드',
  '가방/의류',
  '열쇠/출입증',
  '도서/서류',
  '생활용품',
];

function formatTimestamp(ts: LostItem['createdAt']): string {
  if (!ts) return '방금 전';
  const date = ts.toDate();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function LostItemManager({
  user,
  authReady,
  items,
  loading,
  onSignIn,
  onRegisterItem,
  onMarkReturned,
  onDeleteItem,
}: LostItemManagerProps) {
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [foundLocation, setFoundLocation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('전체');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== '전체' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.foundLocation.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, statusFilter]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError('분실물을 Firestore에 저장하려면 먼저 Google 계정으로 로그인해 주세요.');
      return;
    }

    const trimmedName = itemName.trim();
    const trimmedCategory = category.trim();
    const trimmedLocation = foundLocation.trim();

    if (!trimmedName) {
      setFormError('물품명을 입력해 주세요.');
      return;
    }
    if (trimmedName.length > LOST_ITEM_CONSTRAINTS.MAX_ITEM_NAME_LENGTH) {
      setFormError(`물품명은 ${LOST_ITEM_CONSTRAINTS.MAX_ITEM_NAME_LENGTH}자 이하로 입력해 주세요.`);
      return;
    }
    if (!trimmedCategory) {
      setFormError('분류를 입력해 주세요.');
      return;
    }
    if (trimmedCategory.length > LOST_ITEM_CONSTRAINTS.MAX_CATEGORY_LENGTH) {
      setFormError(`분류는 ${LOST_ITEM_CONSTRAINTS.MAX_CATEGORY_LENGTH}자 이하로 입력해 주세요.`);
      return;
    }
    if (!trimmedLocation) {
      setFormError('발견 장소를 입력해 주세요.');
      return;
    }
    if (trimmedLocation.length > LOST_ITEM_CONSTRAINTS.MAX_FOUND_LOCATION_LENGTH) {
      setFormError(
        `발견 장소는 ${LOST_ITEM_CONSTRAINTS.MAX_FOUND_LOCATION_LENGTH}자 이하로 입력해 주세요.`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onRegisterItem({
        itemName: trimmedName,
        category: trimmedCategory,
        foundLocation: trimmedLocation,
      });
      setItemName('');
      setCategory('');
      setFoundLocation('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnClick = async (itemId: string) => {
    setUpdatingId(itemId);
    try {
      await onMarkReturned(itemId);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteClick = async (itemId: string) => {
    setDeletingId(itemId);
    try {
      await onDeleteItem(itemId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* 분실물 등록 섹션 */}
      <section
        id="register-section"
        aria-labelledby="register-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2
              id="register-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              분실물 등록
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              등록 시 초기 상태는 <span className="font-medium text-slate-700">보관중</span>으로
              Firestore에 저장됩니다.
            </p>
          </div>
        </div>

        {authReady && !user && (
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700">
              분실물을 등록하고 목록을 저장하려면 Google 계정 로그인이 필요합니다.
            </p>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" />
              Google 로그인
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="item-name"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                물품명
              </label>
              <input
                id="item-name"
                type="text"
                value={itemName}
                maxLength={LOST_ITEM_CONSTRAINTS.MAX_ITEM_NAME_LENGTH}
                onChange={(e) => {
                  setItemName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="예: 검정색 장우산"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                분류
              </label>
              <input
                id="item-category"
                type="text"
                list="category-suggestions"
                value={category}
                maxLength={LOST_ITEM_CONSTRAINTS.MAX_CATEGORY_LENGTH}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="예: 전자기기, 지갑/카드"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
              />
              <datalist id="category-suggestions">
                {CATEGORY_SUGGESTIONS.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="found-location"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                발견 장소
              </label>
              <input
                id="found-location"
                type="text"
                value={foundLocation}
                maxLength={LOST_ITEM_CONSTRAINTS.MAX_FOUND_LOCATION_LENGTH}
                onChange={(e) => {
                  setFoundLocation(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="예: 본관 1층 로비"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-700 font-medium">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end pt-1">
            <button
              type="submit"
              disabled={submitting || !authReady}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <PackagePlus className="w-4 h-4" />
              {submitting ? '등록 중...' : '등록하기'}
            </button>
          </div>
        </form>
      </section>

      {/* 분실물 목록 섹션 */}
      <section
        id="list-section"
        aria-labelledby="list-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2
              id="list-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              분실물 보관 목록
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              총 <span className="font-mono-tabular font-medium text-slate-800">{items.length}</span>건
              등록됨
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="물품명, 분류, 장소 검색"
                aria-label="분실물 검색"
                className="h-9 pl-9 pr-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors w-48"
              />
            </div>

            <div
              role="group"
              aria-label="상태 필터"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(['전체', '보관중', '반환 완료'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!authReady || loading ? (
          <div className="divide-y divide-slate-100 mt-2" aria-label="목록 불러오는 중">
            {[0, 1, 2].map((row) => (
              <div key={row} className="py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-40 bg-slate-200 rounded" />
                  <div className="h-3 w-64 bg-slate-100 rounded" />
                </div>
                <div className="h-8 w-24 bg-slate-200 rounded-lg" />
              </div>
            ))}
          </div>
        ) : !user ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-600 mb-4">
              로그인하면 등록한 분실물 목록이 실시간으로 동기화됩니다.
            </p>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              Google 계정으로 시작하기
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              {items.length === 0
                ? '아직 등록된 분실물이 없습니다.'
                : '조건에 일치하는 분실물이 없습니다.'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {items.length === 0
                ? '위 입력칸에 물품명, 분류, 발견 장소를 입력하고 등록하기를 눌러 주세요.'
                : '검색어 또는 상태 필터를 변경해 보세요.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 pr-4">물품명 / 정보</th>
                  <th className="py-3 px-4 whitespace-nowrap">등록 시각</th>
                  <th className="py-3 px-4 whitespace-nowrap">상태</th>
                  <th className="py-3 pl-4 text-right whitespace-nowrap">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const isReturned = item.status === '반환 완료';
                  const isUpdating = updatingId === item.id;
                  const isDeleting = deletingId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pr-4 align-middle">
                        <div className="font-medium text-slate-900">{item.itemName}</div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.foundLocation}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-middle font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(item.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        {isReturned ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            반환 완료
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            보관중
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 pl-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {!isReturned ? (
                            <button
                              type="button"
                              disabled={isUpdating || isDeleting}
                              onClick={() => void handleReturnClick(item.id)}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {isUpdating ? '처리 중...' : '반환 완료'}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 font-mono-tabular">
                              {item.returnedAt ? formatTimestamp(item.returnedAt) : '완료됨'}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={isUpdating || isDeleting}
                            onClick={() => void handleDeleteClick(item.id)}
                            aria-label={`${item.itemName} 삭제`}
                            title="목록에서 삭제"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
