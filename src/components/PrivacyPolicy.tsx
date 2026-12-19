import { ReactNode, useState } from 'react';
import { Trash2 } from 'lucide-react';
import ModalShell from '@/components/ModalShell';
import { OUTSIDE_SERVICES, POLICY_DATE, POLICY_DECISIONS, SENT_DATA } from '@/data/privacyPolicy';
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
  const contact = getSiteInfo().devEmail;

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

        <Section title="1. 서버로 보내는 것">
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

        <Section title="3. 함께 쓰는 외부 서비스">
          <p>앱을 열거나 그 기능을 쓰면 아래 서비스에 접속해요. 이때 인터넷 주소(IP)와 브라우저 종류 같은 접속 정보가 그 회사로 전해져요.</p>
          <ul className="list-disc space-y-1 pl-5">
            {OUTSIDE_SERVICES.map((s) => <li key={s.name}><b>{s.name}</b>: {s.role}</li>)}
          </ul>
        </Section>

        <Section title="4. 보관하는 기간과 지우는 방법">
          <p>오류 제보와 장소 신청을 보관하는 기간: <b>{POLICY_DECISIONS.retention || '아직 정하지 않았어요.'}</b></p>
          <p>저절로 지워지지 않고, 관리자가 확인한 뒤 데이터베이스에서 직접 지워요. 외부 서비스에 남는 기록은 그 회사의 기준에 따라요.</p>
        </Section>

        <Section title="5. 만 14세 미만 어린이와 보호자">
          <p>개인정보 보호법에 따라 만 14세 미만 어린이의 개인정보를 동의받아 처리하려면 보호자(법정대리인)의 동의가 필요해요. 이 앱은 동의가 필요한 개인정보를 일부러 받지 않아요.</p>
          <p>어린이가 실수로 개인정보를 적어 보냈다면 보호자도 아래 방법으로 확인하거나 지워 달라고 할 수 있어요.</p>
        </Section>

        <Section title="6. 보거나 고치거나 지워 달라고 하는 방법">
          <p>보낸 글을 보고 싶거나, 고치고 싶거나, 지우고 싶거나, 더 쓰지 않기를 바라면 아래 연락처로 알려 주세요.</p>
          <p>누가 보냈는지 저장하지 않기 때문에 <b>보낸 날짜, 장소 이름, 글 내용</b>을 알려 줘야 찾을 수 있어요.</p>
        </Section>

        <Section title="7. 책임자와 연락처">
          <p>개인정보 보호책임자: <b>{POLICY_DECISIONS.officer || '아직 정하지 않았어요.'}</b></p>
          {contact && <p>앱 문의: <a href={`mailto:${contact}`} className="font-bold text-primary underline break-all">{contact}</a></p>}
        </Section>

        <p className="text-sm text-muted-foreground">이 내용은 {POLICY_DATE}에 썼어요. 바뀌면 이 화면과 버전 내역에 알려요.</p>
      </div>
    </ModalShell>
  );
};

export default PrivacyPolicy;
