import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalDocument } from "@/components/common/LegalDocument";
import { RSS_ALTERNATE, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "이용약관",
  description: `${SITE_NAME} 이용 조건과 게시물 운영 기준을 안내합니다.`,
  alternates: { canonical: "/terms", types: RSS_ALTERNATE },
};

export default function TermsPage() {
  return (
    <LegalDocument title="이용약관" effectiveDate="2027년 1월 1일">
      <h2>1. 목적</h2>
      <p>
        이 약관은 {SITE_NAME}(이하 &ldquo;서비스&rdquo;)를 이용하는 조건과 운영자·이용자의 권리와 책임을 정합니다.
      </p>

      <h2>2. 가입과 계정</h2>
      <ul>
        <li>만 14세 이상이면 누구나 이메일로 가입할 수 있습니다.</li>
        <li>다른 사람의 정보로 가입하거나 계정을 다른 사람과 함께 쓸 수 없습니다.</li>
        <li>비밀번호는 이용자가 직접 안전하게 관리해야 합니다.</li>
      </ul>

      <h2>3. 게시물의 권리</h2>
      <ul>
        <li>글, 댓글, 이미지의 저작권은 작성한 사람에게 있습니다.</li>
        <li>
          작성자는 서비스 안에서 게시물을 저장하고 보여주는 데 필요한 범위에서 운영자가 게시물을 이용하는 것을
          허락합니다. 여기에는 목록, 검색, RSS, 공유용 미리보기가 포함됩니다.
        </li>
        <li>다른 사람의 저작물을 쓸 때는 허락을 받거나 출처를 밝혀야 합니다.</li>
      </ul>

      <h2>4. 금지하는 행위</h2>
      <ul>
        <li>법령을 위반하거나 다른 사람의 권리를 침해하는 행위</li>
        <li>욕설, 차별, 괴롭힘, 음란물 게시</li>
        <li>다른 사람의 개인정보 공개</li>
        <li>광고성 글의 반복 게시, 자동화 도구를 이용한 대량 가입이나 게시</li>
        <li>악성 코드 배포, 취약점 공격 등 서비스 운영을 방해하는 행위</li>
      </ul>

      <h2>5. 게시물 삭제와 이용 제한</h2>
      <p>
        운영자는 위 기준을 위반한 게시물을 숨기거나 삭제하고, 계정을 정지할 수 있습니다. 조치에 이의가 있거나
        권리를 침해하는 게시물을 발견하면 아래 문의처로 알려주세요.
      </p>

      <h2>6. 탈퇴</h2>
      <p>
        회원은 계정 설정에서 언제든지 탈퇴할 수 있습니다. 탈퇴하면 계정 정보와 비공개 글은 삭제되고, 공개한 글과
        댓글은 &ldquo;탈퇴한 회원&rdquo; 이름으로 남습니다. 지우고 싶은 글과 댓글은 탈퇴 전에 삭제해주세요.
      </p>

      <h2>7. 서비스의 변경과 책임</h2>
      <ul>
        <li>서비스는 무료로 제공되며, 점검이나 운영 사정에 따라 바뀌거나 중단될 수 있습니다.</li>
        <li>중요한 글은 이용자가 따로 보관해주세요.</li>
        <li>
          운영자는 이용자가 올린 내용의 정확성을 보증하지 않으며, 고의나 중대한 과실이 없는 한 무료 서비스 이용으로
          생긴 손해에 책임지지 않습니다.
        </li>
      </ul>

      <h2>8. 개인정보</h2>
      <p>
        개인정보는 <Link href="/privacy">개인정보처리방침</Link>에 따라 처리합니다.
      </p>

      <h2>9. 약관 변경과 준거법</h2>
      <p>
        약관이 바뀌면 시행 전에 이 페이지에서 알립니다. 이 약관에는 대한민국 법을 적용합니다.
      </p>

      <h2>10. 문의처</h2>
      <p>
        {SITE_NAME} 운영자, <ContactEmail />
      </p>
    </LegalDocument>
  );
}
