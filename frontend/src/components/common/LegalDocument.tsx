interface LegalDocumentProps {
  title: string;
  /** 예: "2027년 1월 1일" */
  effectiveDate: string;
  children: React.ReactNode;
}

/** 이용약관·개인정보처리방침 공통 틀 */
export function LegalDocument({ title, effectiveDate, children }: LegalDocumentProps) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-2 text-sm">시행일: {effectiveDate}</p>
      <div className="prose prose-neutral dark:prose-invert mt-6 max-w-none break-words">
        {children}
      </div>
    </main>
  );
}

/**
 * 운영자 문의 이메일. 저장소가 공개되어 있어 코드에 적지 않고 환경변수(NEXT_PUBLIC_CONTACT_EMAIL)로 받는다.
 * 비어 있으면 안내 문구가 그대로 보이므로 공개 전에 반드시 설정한다.
 */
export function ContactEmail() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!email) return <span>(문의 이메일이 아직 설정되지 않았습니다)</span>;
  return <a href={`mailto:${email}`}>{email}</a>;
}
