import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** 브라우저(localStorage)에만 보관하는 작성 중 원고 — 서버의 "임시저장(DRAFT)"과는 별개다. */
export interface PostDraft {
  title: string;
  slug: string;
  categoryId: string;
  tags: string[];
  thumbnailUrl: string | null;
  content: string;
  /** 저장 시각 (ms) */
  savedAt: number;
}

interface DraftState {
  /** key: `${userId}:new` (새 글) 또는 `${userId}:${postId}` (수정 중인 글) */
  drafts: Record<string, PostDraft>;
  saveDraft: (key: string, draft: PostDraft) => void;
  clearDraft: (key: string) => void;
  /** 탈퇴 시 — 이 브라우저에 남은 그 회원의 원고를 모두 지운다 */
  clearUserDrafts: (userId: string) => void;
}

/**
 * 저장·삭제 직전에 localStorage를 다시 읽는다 — 이 스토어는 원고 전체를 한 덩어리로 쓰기 때문에,
 * 다른 탭이 그사이 저장한 원고를 모른 채 쓰면 그 원고가 지워진다. (localStorage는 동기라 바로 반영된다)
 */
function syncFromStorage() {
  void useDraftStore.persist.rehydrate();
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: {},
      saveDraft: (key, draft) => {
        syncFromStorage();
        set((state) => ({ drafts: { ...state.drafts, [key]: draft } }));
      },
      clearDraft: (key) => {
        syncFromStorage();
        set((state) => {
          const drafts = { ...state.drafts };
          delete drafts[key];
          return { drafts };
        });
      },
      clearUserDrafts: (userId) => {
        syncFromStorage();
        set((state) => ({
          drafts: Object.fromEntries(
            Object.entries(state.drafts).filter(([key]) => !key.startsWith(`${userId}:`)),
          ),
        }));
      },
    }),
    {
      name: "lsh-blog-post-drafts",
      storage: createJSONStorage(() => localStorage),
      // SSR 단계에는 localStorage가 없다 — 클라이언트 마운트 후 rehydrate()를 직접 호출한다.
      skipHydration: true,
    },
  ),
);
