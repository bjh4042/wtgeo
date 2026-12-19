import { useState } from 'react';
import { GraduationCap, MapPinPlus } from 'lucide-react';
import { ACTIVITIES, Activity, ActivityGroup, isStepDone } from '@/data/activities';
import { getWorksheets } from '@/lib/studentStore';
import ModalShell from './ModalShell';

const GROUPS: ActivityGroup[] = ['탐험 미션', '놀이와 연습', '자료 살펴보기'];

interface Props {
  grade: 3 | 4;
  onSelect: (activity: Activity) => void;
  onPlaceRequest: () => void;
  onTeacher: () => void;
  onClose: () => void;
}

const ActivityHub = ({ grade, onSelect, onPlaceRequest, onTeacher, onClose }: Props) => {
  const [records] = useState(getWorksheets);
  return (
    <ModalShell title="🎒 활동" onClose={onClose} wide footer={
      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" onClick={onPlaceRequest} className="btn-soft"><MapPinPlus size={20} />지도에 없는 장소 알리기</button>
        <button type="button" onClick={onTeacher} className="btn-soft"><GraduationCap size={20} />선생님 화면</button>
      </div>
    }>
      <div className="space-y-5">
        {GROUPS.map((g) => (
          <section key={g}>
            <h3 className="mb-2 text-lg font-bold text-foreground">{g}</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ACTIVITIES.filter((a) => a.group === g && a.grades.includes(grade)).map((a) => {
                const answers = records[a.id]?.answers;
                const done = a.steps && answers ? a.steps.filter((s) => isStepDone(s, answers[s.id])).length : 0;
                return (
                  <button key={a.id} type="button" onClick={() => onSelect(a)} className="flex items-start gap-3 rounded-xl border-2 bg-background p-3 text-left cursor-pointer hover:border-primary hover:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <span className="text-3xl leading-none" aria-hidden="true">{a.emoji}</span>
                    <span className="min-w-0">
                      <span className="block text-base font-bold text-foreground">{a.title}</span>
                      <span className="block text-sm leading-snug text-muted-foreground">{a.summary}</span>
                      {done > 0 && <span className="mt-1 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-sm font-bold text-primary">{done === a.steps!.length ? '완성했어요' : `${a.steps!.length}개 중 ${done}개 했어요`}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </ModalShell>
  );
};

export default ActivityHub;
