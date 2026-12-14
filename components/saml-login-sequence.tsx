import type { ReactNode } from "react";
import styles from "./saml-login-sequence.module.css";

type Message = {
  step: string;
  direction: "request" | "reply" | "internal";
  label: string;
  note?: string;
  payload?: "SAMLRequest" | "SAMLResponse";
};

type Exchange = {
  server: "SP" | "IdP";
  title: string;
  subtitle?: string;
  fields: Record<string, ReactNode>;
  expand: string;
  messages: Message[];
};

const exchanges = {
  redirect: {
    server: "SP",
    title: "위키가 저장한 값",
    fields: { "요청 ID": "_req42", r7K2: "→ /docs/42" },
    expand: "302 헤더",
    messages: [
      { step: "01", direction: "request", label: "GET /docs/42" },
      { step: "02", direction: "reply", label: "302 · 인증 서버로 이동", note: "Location → SSO URL", payload: "SAMLRequest" },
    ],
  },
  request: {
    server: "IdP",
    title: "SAMLRequest",
    subtitle: "URL 쿼리 · AuthnRequest",
    fields: {
      ID: "_req42", Issuer: "위키의 Entity ID", Destination: "IdP SSO URL",
      "응답 주소": "위키 ACS URL", "별도 쿼리": "RelayState = r7K2",
    },
    expand: "요청 XML",
    messages: [
      { step: "03", direction: "request", label: "GET /saml/sso", note: "SAMLRequest + RelayState", payload: "SAMLRequest" },
      { step: "04", direction: "reply", label: "회사 로그인 화면" },
      { step: "05", direction: "request", label: "회사 계정으로 인증", note: "비밀번호 · 필요시 추가 인증" },
      { step: "06", direction: "reply", label: "자동 제출 HTML 폼", note: "SAMLResponse + RelayState", payload: "SAMLResponse" },
    ],
  },
  response: {
    server: "SP",
    title: "SAMLResponse",
    subtitle: "POST 폼 · 서명된 Assertion 포함",
    fields: {
      InResponseTo: "_req42", Issuer: "IdP의 Entity ID", Audience: "위키의 Entity ID",
      Recipient: "위키 ACS URL", NameID: <>woosub@<wbr />example.com</>, "별도 폼 필드": "RelayState = r7K2",
    },
    expand: "응답 XML",
    messages: [
      { step: "07", direction: "request", label: "POST /saml/acs", note: "SAMLResponse + RelayState", payload: "SAMLResponse" },
      { step: "08", direction: "internal", label: "응답 검증 및 계정 연결", note: "서명 · 발급자 · 대상 · 수신 주소 · 요청 ID · 유효 시간 · 재사용 여부" },
      { step: "09", direction: "reply", label: "303 · /docs/42로 이동", note: "Set-Cookie · 위키 세션 발급" },
    ],
  },
  session: {
    server: "SP",
    title: "위키 로그인 세션",
    fields: { WIKI_SID: "s8X…", displayName: "신우섭" },
    expand: "세션 헤더",
    messages: [
      { step: "10", direction: "request", label: "GET /docs/42", note: "Cookie · 위키 세션 전달" },
      { step: "11", direction: "reply", label: "200 · 문서 표시" },
    ],
  },
} satisfies Record<string, Exchange>;

export function SamlLoginSequence({ children }: { children: ReactNode }) {
  return (
    <figure className={styles.sequence} aria-label="신우섭의 위키 로그인 시퀀스">
      <div className={styles.actors}>
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20" />
          </svg>
          <strong>위키 (SP)</strong>
          <small>wiki.example.com</small>
        </span>
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M2 9H22M6 6.5H6.1M9 6.5H9.1" />
          </svg>
          <strong>사용자 브라우저</strong>
          <small>신우섭</small>
        </span>
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2Q8 5 4 5V12Q4 18 12 22Q20 18 20 12V5Q16 5 12 2ZM8 12L11 15L16 9" />
          </svg>
          <strong>인증 서버 (IdP)</strong>
          <small>id.example.com</small>
        </span>
      </div>
      {children}
    </figure>
  );
}

function Arrow({ server, message }: { server: Exchange["server"]; message: Message }) {
  const { direction, payload } = message;
  const internal = direction === "internal";
  const reply = direction === "reply";
  const name = server === "SP" ? "위키" : "인증 서버";
  const label = internal ? "위키 내부 처리" : reply ? `${name}에서 브라우저로` : `브라우저에서 ${name}로`;
  const left = reply ? server === "IdP" : server === "SP";
  return (
    <svg role="img" aria-label={label} className={styles.arrow} data-payload={payload}
      style={{ transform: left ? undefined : "scaleX(-1)" }}
      height={internal ? 21 : 12} fill="none" stroke="currentColor" strokeWidth={payload ? 2 : 1.5}>
      {internal ? (
        <path d="M2 2H36V15H3M10 10L3 15L10 20" />
      ) : (
        <>
          <line x1="2" x2="99%" y1="6" y2="6" strokeDasharray={reply ? "5 3" : undefined} />
          <path d="M10 1L2 6L10 11" />
        </>
      )}
    </svg>
  );
}

export function SamlExchange({ phase, children }: { phase: keyof typeof exchanges; children: ReactNode }) {
  const exchange: Exchange = exchanges[phase];
  return (
    <details className={styles.exchange}>
      <summary className={styles.row}>
        <span className={styles.messages} data-server={exchange.server}>
          {exchange.messages.map(message => (
            <span className={styles.message} key={message.step}>
              <span><small>{message.step}</small> {message.label}</span>
              {message.note && <small>{message.note}</small>}
              <Arrow server={exchange.server} message={message} />
            </span>
          ))}
        </span>
        <span className={styles.fields}>
          <strong data-payload={exchange.title}>{exchange.title}</strong>
          {exchange.subtitle && <small>{exchange.subtitle}</small>}
          {Object.entries(exchange.fields).map(([key, value]) => (
            <span key={key}><small>{key}</small> {value}</span>
          ))}
          <span className={styles.toggle}>{exchange.expand}</span>
        </span>
      </summary>
      <div className={styles.packet}>{children}</div>
    </details>
  );
}
