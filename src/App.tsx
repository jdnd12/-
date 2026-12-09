import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogIn, LogOut } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LostItemManager } from './components/LostItemManager';
import { StorageCalculator } from './components/StorageCalculator';
import type { LostItem } from './types/lostItem';

function LostAndFoundWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [items, setItems] = useState<LostItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setItems([]);
        setLoadingItems(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    setLoadingItems(true);
    const collectionPath = 'lostItems';
    const itemsQuery = query(
      collection(db, collectionPath),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const fetched: LostItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            itemName: String(data.itemName ?? ''),
            category: String(data.category ?? ''),
            foundLocation: String(data.foundLocation ?? ''),
            status: data.status === '반환 완료' ? '반환 완료' : '보관중',
            ownerId: String(data.ownerId ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
            returnedAt: data.returnedAt ?? null,
          };
        });

        fetched.sort((a, b) => {
          const timeA = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const timeB = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return timeB - timeA;
        });

        setItems(fetched);
        setLoadingItems(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '로그인에 실패했습니다.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google 로그인 중 오류가 발생했습니다. 팝업 차단을 확인 후 다시 시도해 주세요.');
      }
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const handleRegisterItem = async (input: {
    itemName: string;
    category: string;
    foundLocation: string;
  }) => {
    if (!uid) return;
    const collectionPath = 'lostItems';
    try {
      await addDoc(collection(db, collectionPath), {
        itemName: input.itemName,
        category: input.category,
        foundLocation: input.foundLocation,
        status: '보관중',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, collectionPath);
      } catch (wrapped) {
        setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleMarkReturned = async (itemId: string) => {
    const docPath = `lostItems/${itemId}`;
    try {
      await updateDoc(doc(db, 'lostItems', itemId), {
        status: '반환 완료',
        returnedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      } catch (wrapped) {
        setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const docPath = `lostItems/${itemId}`;
    try {
      await deleteDoc(doc(db, 'lostItems', itemId));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      } catch (wrapped) {
        setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const stats = useMemo(() => {
    const total = items.length;
    const stored = items.filter((item) => item.status === '보관중').length;
    const returned = items.filter((item) => item.status === '반환 완료').length;
    return { total, stored, returned };
  }, [items]);

  const todayFormatted = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            분실물 관리 센터
          </a>

          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#register-section"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              분실물 등록
            </a>
            <a
              href="#list-section"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              보관 목록
            </a>
            <a
              href="#calculator-section"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              기한 계산기
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {!authReady ? (
              <span className="text-xs text-slate-400 whitespace-nowrap">확인 중...</span>
            ) : user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {user.displayName ? `${user.displayName} · 로그아웃` : '로그아웃'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Google 로그인
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 space-y-8">
        {authError && (
          <div
            role="alert"
            className="p-4 bg-white border border-red-200 rounded-xl text-sm text-red-700"
          >
            {authError}
          </div>
        )}

        {/* 요약 지표 스트립 */}
        <section aria-label="보관 현황 요약" className="bg-white border border-slate-200 rounded-xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">전체 등록 물품</div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-slate-900">
                {stats.total}건
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">현재 보관중</div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-amber-700">
                {stats.stored}건
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">반환 완료</div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-emerald-700">
                {stats.returned}건
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">오늘 기준일</div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-slate-900">
                {todayFormatted}
              </div>
            </div>
          </div>
        </section>

        {/* 메인 작업 영역: 분실물 등록/목록 + 보관 기한 계산기 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <LostItemManager
              user={user}
              authReady={authReady}
              items={items}
              loading={loadingItems}
              onSignIn={handleSignIn}
              onRegisterItem={handleRegisterItem}
              onMarkReturned={handleMarkReturned}
              onDeleteItem={handleDeleteItem}
            />
          </div>

          <div className="lg:col-span-5">
            <StorageCalculator />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LostAndFoundWorkspace />
    </ErrorBoundary>
  );
}
