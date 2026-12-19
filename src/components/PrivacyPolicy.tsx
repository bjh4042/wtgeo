import { ReactNode, useState } from 'react';
import { Trash2 } from 'lucide-react';
import ModalShell from '@/components/ModalShell';
import { ENTRUSTED, OUTSIDE_SERVICES, POLICY_DATE, POLICY_OFFICER, POLICY_RETENTION, SAFETY_MEASURES, SENT_DATA } from '@/data/privacyPolicy';
import { getSiteInfo } from '@/data/dataManager';
import { clearDeviceData } from '@/lib/studentStore';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2">
    <h3 className="text-lg font-bold text-foreground">{title}</h3>
    {children}
  </section>
);

const PrivacyPolicy = ({ onClose }: { onClose: () => void }) => {
  const [asking, setAsking] = useState(false);
  const { devEmail: contact, devName, devTitle1 } = getSiteInfo();
  const officer = [devName, devTitle1].filter(Boolean).join(', ');

  const clearAll = () => {
    clearDeviceData();
    // 화면에 남아 있는 값까지 없애려고 첫 화면부터 다시 연다.
    window.location.replace(window.location.pathname);
  };

  return (
    <ModalShell title="개인정보 처리방침" onClose={onClose}>
      <div className="space-y-6 text-base leading-relaxed text-foreground break-keep">
        <p>
          거제 탐험대는 회원 가입이 없고 이름, 생년월일, 연락처를 묻지 않아요.
          그래도 글을 쓰는 칸에 적은 내용은 서버로 갈 수 있으니 <b>나나 친구를 알아볼 수 있는 내용은 쓰지 마세요.</b>
        </p>

        <Section title="1. 무엇을, 왜 받나요">
          <ul className="space-y-2">
            {SENT_DATA.map((d) => (
              <li key={d.when} className="rounded-xl border p-3">
                <p className="font-bold">{d.when}</p>
                <p>{d.what}</p>
                <p className="text-sm text-muted-foreground">{d.why} 써요. {d.where}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="2. 이 기기에만 남는 것">
          <p>활동지에 쓴 글, 내 코스, 모은 도장, 고른 학교와 학년, 글자 크기는 이 기기의 브라우저에만 저장하고 서버로 보내지 않아요. 함께 쓰는 기기라면 다 쓴 뒤에 지워 주세요.</p>
          {asking ? (
            <div role="alert">
              <p className="mb-2 font-bold">이 기기의 활동지와 내 코스, 도장이 모두 지워져요. 되돌릴 수 없어요.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAsking(false)} className="btn-soft flex-1 justify-center">그만두기</button>
                <button type="button" onClick={clearAll} className="btn-danger flex-1 justify-center">모두 지우기</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="btn-soft w-full justify-center">
              <Trash2 size={18} />이 기기에 남은 기록 지우기
            </button>
          )}
        </Section>

        <Section title="3. 얼마나 두고, 어떻게 지우나요">
          <ul className="list-disc space-y-1 pl-5">
            <li>오류 제보와 장소 신청: <b>{POLICY_RETENTION}</b> 두고 지워요. 일이 끝나면 더 일찍 지우기도 해요.</li>
            <li>챗봇 질문: 앱 데이터베이스에 저장하지 않아요.</li>
            <li>방문 횟수: 숫자만 있어 누구인지 알 수 없어서 계속 둬요.</li>
          </ul>
          <p>관리자가 관리자 화면에서 지워요. 지운 글은 앱에서 되살릴 수 없어요.</p>
        </Section>

        <Section title="4. 다른 곳에 주나요">
          <p>받은 글을 팔거나 다른 사람에게 주지 않아요. 앱을 움직이는 데 필요한 일만 아래 외국 회사에 맡겨요. 제보나 신청을 보낼 때, 챗봇에 물어볼 때, 앱에 접속할 때 인터넷으로 바로 전해져요.</p>
          <ul className="space-y-2">
            {ENTRUSTED.map((c) => (
              <li key={c.name} className="rounded-xl border p-3">
                <p className="font-bold">{c.name}</p>
                <p>{c.role}</p>
                <dl className="mt-1 space-y-1 text-sm text-muted-foreground">
                  <div><dt className="inline font-bold">전해지는 것: </dt><dd className="inline">{c.items}</dd></div>
                  <div><dt className="inline font-bold">처리하는 나라: </dt><dd className="inline">{c.country}</dd></div>
                  <div><dt className="inline font-bold">두는 기간: </dt><dd className="inline">{c.period}</dd></div>
                  <div><dt className="inline font-bold">문의: </dt><dd className="inline break-all">{c.contact}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <p>글이 외국으로 가는 것을 바라지 않으면 챗봇, 오류 제보, 장소 신청을 쓰지 않으면 돼요. 지도와 활동은 그대로 쓸 수 있어요. 접속 정보는 앱을 여는 동안 전해져서, 이것도 바라지 않으면 앱을 쓰지 않아야 해요.</p>
        </Section>

        <Section title="5. 저절로 전해지는 정보">
          <p>앱을 열면 인터넷 주소(IP)와 브라우저 종류 같은 접속 정보가 앱 서버와 카카오맵으로 전해져요. 길 찾기에 OSRM을 쓸 때는 OSRM에도 전해져요. 운영자는 이 정보로 누구인지 알아내려고 하지 않아요.</p>
          <ul className="list-disc space-y-1 pl-5">
            {OUTSIDE_SERVICES.map((s) => <li key={s.name}><b>{s.name}</b>: {s.role}</li>)}
          </ul>
          <p>챗봇이나 길 찾기를 너무 자주 부르거나 관리자 비밀번호를 여러 번 틀리는 것을 막으려고 인터넷 주소를 잠깐 확인해요. 데이터베이스에는 저장하지 않아요.</p>
          <p>앱은 이 기기의 저장 공간(localStorage)을 써요. 바라지 않으면 위의 지우기 단추나 브라우저 설정에서 지울 수 있어요. 지우면 활동 기록도 사라져요.</p>
        </Section>

        <Section title="6. 안전하게 지키는 방법">
          <ul className="list-disc space-y-1 pl-5">
            {SAFETY_MEASURES.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </Section>

        <Section title="7. 만 14세 미만 어린이와 보호자">
          <p>이 앱은 어린이의 이름이나 연락처를 묻지 않고, 보호자(법정대리인)의 동의가 필요한 개인정보를 일부러 받지 않아요.</p>
          <p>어린이가 실수로 개인정보를 적어 보낸 것을 알면 바로 지워요. 보호자도 아래 방법으로 확인하거나 지워 달라고 할 수 있어요.</p>
        </Section>

        <Section title="8. 보거나 고치거나 지워 달라고 하는 방법">
          <p>보낸 글을 보고 싶거나, 고치고 싶거나, 지우고 싶거나, 더 쓰지 않기를 바라면 아래 연락처로 알려 주세요.</p>
          <p>누가 보냈는지 저장하지 않기 때문에 <b>보낸 날짜, 장소 이름, 글 내용</b>을 알려 줘야 찾을 수 있어요.</p>
        </Section>

        <Section title="9. 책임자와 연락처">
          <p>개인정보 보호책임자: <b>{POLICY_OFFICER}</b>{officer && <> ({officer})</>}</p>
          {contact && <p>이메일: <a href={`mailto:${contact}`} className="font-bold text-primary underline break-all">{contact}</a></p>}
          <p>다른 곳의 도움이 필요하면 아래로 물어볼 수 있어요.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>개인정보침해 신고센터: 국번 없이 118</li>
            <li>개인정보 분쟁조정위원회: 1833-6972</li>
          </ul>
        </Section>

        <p className="text-sm text-muted-foreground">이 내용은 {POLICY_DATE}에 썼어요. 바뀌면 이 화면과 버전 내역에 알려요.</p>
      </div>
    </ModalShell>
  );
};

export default PrivacyPolicy;
