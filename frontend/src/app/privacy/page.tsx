import type { Metadata } from "next";
import { ContactEmail, LegalDocument } from "@/components/common/LegalDocument";
import { RSS_ALTERNATE, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `${SITE_NAME}가 수집하는 개인정보와 이용 목적, 보관 기간을 안내합니다.`,
  alternates: { canonical: "/privacy", types: RSS_ALTERNATE },
};

// ⚠️ 수집 항목·쿠키·외부 서비스가 바뀌면 이 문서와 시행일도 함께 고친다.
export default function PrivacyPage() {
  return (
    <LegalDocument title="개인정보처리방침" effectiveDate="2027년 1월 1일">
      <p>
        {SITE_NAME}(이하 &ldquo;서비스&rdquo;)는 서비스 제공에 필요한 최소한의 개인정보만 수집하며, 아래와 같이
        처리합니다.
      </p>

      <h2>1. 수집하는 정보와 이용 목적</h2>
      <table>
        <thead>
          <tr>
            <th>구분</th>
            <th>수집 항목</th>
            <th>이용 목적</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>회원가입·로그인</td>
            <td>이메일, 비밀번호, 닉네임</td>
            <td>회원 식별, 로그인, 작성자 표시</td>
          </tr>
          <tr>
            <td>비회원 댓글</td>
            <td>닉네임, 댓글 삭제용 비밀번호</td>
            <td>작성자 표시, 본인 댓글 삭제</td>
          </tr>
          <tr>
            <td>글·댓글 작성</td>
            <td>작성한 내용과 올린 이미지</td>
            <td>게시물 제공</td>
          </tr>
          <tr>
            <td>좋아요</td>
            <td>회원 식별값, 비회원은 쿠키에 저장한 임의의 값</td>
            <td>중복 방지, 누른 상태 유지</td>
          </tr>
          <tr>
            <td>글 조회</td>
            <td>IP 주소를 되돌릴 수 없게 변환한 값</td>
            <td>조회수 중복 집계 방지</td>
          </tr>
          <tr>
            <td>서비스 이용 기록</td>
            <td>IP 주소, 접속 시각, 로그인 시도한 이메일</td>
            <td>부정 이용 방지, 장애 확인</td>
          </tr>
        </tbody>
      </table>
      <p>비밀번호는 원래 값을 알 수 없도록 암호화(해시)하여 저장합니다.</p>

      <h2>2. 보관 기간과 파기</h2>
      <ul>
        <li>
          <strong>회원 정보:</strong> 탈퇴할 때까지 보관하며, 탈퇴하면 이메일·닉네임·비밀번호를 바로 삭제합니다.
        </li>
        <li>
          <strong>공개한 글과 댓글:</strong> 탈퇴 후에도 &ldquo;탈퇴한 회원&rdquo; 이름으로 남습니다. 탈퇴 전에 직접
          삭제하거나, 탈퇴 후 아래 문의처로 삭제를 요청할 수 있습니다.
        </li>
        <li>
          <strong>삭제한 글과 댓글, 올린 이미지:</strong> 글과 댓글은 화면에서 바로 사라지지만 복구와 분쟁 대응을
          위해 데이터베이스에 남을 수 있고, 이미지는 저장소에 남을 수 있습니다. 완전한 삭제를 원하면 문의처로
          요청해주세요.
        </li>
        <li>
          <strong>비회원 댓글 정보와 조회 기록:</strong> 서비스를 운영하는 동안 보관합니다.
        </li>
        <li>
          <strong>서비스 이용 기록:</strong> 아래 호스팅 업체의 로그 보관 기간이 지나면 삭제됩니다.
        </li>
      </ul>
      <p>법령에서 보관을 요구하는 정보는 해당 기간 동안 보관합니다.</p>

      <h2>3. 처리 위탁과 국외 이전</h2>
      <p>
        서비스 운영을 위해 아래 업체를 이용하며, 정보는 서비스를 이용하는 시점에 네트워크를 통해 전송되어 각 업체의
        국외 서버에 저장될 수 있습니다.
      </p>
      <table>
        <thead>
          <tr>
            <th>업체</th>
            <th>맡기는 일</th>
            <th>전달되는 정보</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Vercel Inc.</td>
            <td>웹사이트 호스팅</td>
            <td>접속 기록, 로그인 시 입력한 정보</td>
          </tr>
          <tr>
            <td>Railway Corp.</td>
            <td>API 서버 호스팅</td>
            <td>서비스 이용 중 주고받는 정보, 접속 기록</td>
          </tr>
          <tr>
            <td>Prisma Data, Inc.</td>
            <td>데이터베이스 호스팅</td>
            <td>회원 정보, 글, 댓글, 좋아요, 조회 기록</td>
          </tr>
          <tr>
            <td>Cloudinary Ltd.</td>
            <td>이미지 저장·전송</td>
            <td>올린 이미지, 이미지를 볼 때의 접속 기록</td>
          </tr>
        </tbody>
      </table>
      <p>이 밖에는 법령에 따른 요청이 없는 한 개인정보를 제3자에게 제공하지 않습니다.</p>

      <h2>4. 쿠키와 브라우저 저장소</h2>
      <ul>
        <li>
          <strong>로그인 쿠키:</strong> 로그인 상태를 유지합니다.
        </li>
        <li>
          <strong>비회원 좋아요 쿠키:</strong> 좋아요를 누르면 만들어지며 1년 동안 유지됩니다.
        </li>
        <li>
          <strong>브라우저 저장소:</strong> 작성 중인 글과 화면 테마를 이 브라우저에만 저장합니다.
        </li>
      </ul>
      <p>
        광고나 행동 추적을 위한 쿠키는 사용하지 않습니다. 브라우저 설정에서 쿠키를 막을 수 있지만, 이 경우 로그인과
        좋아요가 동작하지 않을 수 있습니다.
      </p>

      <h2>5. 이용자의 권리</h2>
      <p>
        회원은 언제든지 계정 설정에서 본인 정보를 확인하고 탈퇴할 수 있습니다. 개인정보의 열람, 정정, 삭제, 처리
        정지는 아래 문의처로 요청할 수 있습니다.
      </p>

      <h2>6. 만 14세 미만 아동</h2>
      <p>서비스는 만 14세 이상만 가입할 수 있으며, 만 14세 미만 아동의 개인정보를 수집하지 않습니다.</p>

      <h2>7. 안전성 확보 조치</h2>
      <p>
        비밀번호 암호화, 전송 구간 암호화(HTTPS), 접근 권한 제한, 반복 시도 차단, 보안 업데이트 점검을 하고 있습니다.
      </p>

      <h2>8. 문의처</h2>
      <p>
        개인정보 보호 담당: {SITE_NAME} 운영자, <ContactEmail />
      </p>
      <p>
        개인정보 침해 상담은 개인정보침해신고센터(국번 없이 118)나 개인정보분쟁조정위원회(1833-6972)에서 받을 수
        있습니다.
      </p>

      <h2>9. 변경 안내</h2>
      <p>내용이 바뀌면 시행 전에 이 페이지에서 알립니다.</p>
    </LegalDocument>
  );
}
