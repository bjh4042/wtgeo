import { useState, useEffect, useRef } from 'react';
import { X, Trophy, Clock, CheckCircle, XCircle } from 'lucide-react';
import { QuizQuestion } from '@/data/quiz';
import { countQuestionsByTopic, fetchRandomQuestionsByGrade, QUIZ_TOPICS, QuizTopic } from '@/data/quizManager';
import { findRelatedPlace } from '@/lib/quizRelated';
import { Place } from '@/data/places';
import { MapContent } from '@/data/content';

interface QuizPopupProps {
  onClose: () => void;
  grade?: 3 | 4 | null;
  onPlaceSelect?: (p: Place) => void;
  onContentSelect?: (c: MapContent) => void;
}

type QuizState = 'intro' | 'playing' | 'result';

const QuizPopup = ({ onClose, grade = 3, onPlaceSelect, onContentSelect }: QuizPopupProps) => {
  const isGrade4 = grade === 4;
  const regionLabel = isGrade4 ? '경상남도' : '거제';
  const quizTitle = isGrade4 ? '🗺️ 경상남도 탐험 퀴즈' : '🎯 거제 탐험 퀴즈';
  const quizIntro = isGrade4 ? '경상남도에 대해 얼마나 알고 있나요?' : '거제시에 대해 얼마나 알고 있나요?';
  const [state, setState] = useState<QuizState>('intro');
  const [topic, setTopic] = useState<QuizTopic>('all');
  const [counts, setCounts] = useState<Record<QuizTopic, number> | null>(null);
  useEffect(() => { countQuestionsByTopic(isGrade4 ? '4' : '3').then(setCounts); }, [isGrade4]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [score, setScore] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const answersRef = useRef<(number | null)[]>([]);
  const questionsRef = useRef<QuizQuestion[]>([]);
  const maxTime = 600; // 10분

  // onClose 는 부모가 다시 그려질 때마다 새 함수가 되므로 ref 로 받는다.
  // (의존성에 넣으면 정리 함수가 실행되어 진행 중인 타이머가 멈춘다)
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (timerRef.current) clearInterval(timerRef.current);
      if (trigger && document.contains(trigger)) setTimeout(() => trigger.focus({ preventScroll: true }), 0);
    };
  }, []);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { questionsRef.current = questions; }, [questions]);

  const startQuiz = async (retry?: QuizQuestion[]) => {
    const gradeKey: '3' | '4' = isGrade4 ? '4' : '3';
    const randomQs = retry ?? await fetchRandomQuestionsByGrade(gradeKey, 10, topic);
    if (randomQs.length === 0) {
      alert('등록된 문제가 없습니다. 관리자에게 문의하세요.');
      return;
    }
    const initAnswers = Array(randomQs.length).fill(null);
    setQuestions(randomQs);
    setAnswers(initAnswers);
    answersRef.current = initAnswers;
    questionsRef.current = randomQs;
    setCurrentQ(0);
    setElapsed(0);
    setScore(0);
    setState('playing');
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsed(prev => {
        if (prev >= maxTime - 1) {
          finishQuizWithAnswers();
          return maxTime;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const finishQuizWithAnswers = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    const qList = questionsRef.current;
    const aList = answersRef.current;
    const s = aList.reduce((acc, a, i) => acc + (a === qList[i]?.answer ? 1 : 0), 0);
    setScore(s);
    setState('result');
  };

  const finishQuiz = () => {
    finishQuizWithAnswers();
  };

  const selectAnswer = (ansIdx: number) => {
    const newAnswers = [...answersRef.current];
    newAnswers[currentQ] = ansIdx;
    setAnswers(newAnswers);
    answersRef.current = newAnswers;

    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
      }
    }, 300);
  };

  const getGrade = () => {
    // 정답 비율 기준 등급 (시간은 정보로만 표시). 문제가 10개보다 적게 등록되어 있어도 같은 기준을 쓴다.
    const total = questions.length || 10;
    const ratio = score / total;
    if (ratio >= 0.9) return { grade: 'S', color: '#FFD700', emoji: '🏆', label: `최고예요! ${regionLabel} 박사!` };
    if (ratio >= 0.7) return { grade: 'A', color: '#4CAF50', emoji: '🎖️', label: `잘했어요! ${regionLabel} 탐험가!` };
    if (ratio >= 0.5) return { grade: 'B', color: '#2196F3', emoji: '👍', label: '좋아요! 조금 더 공부해봐요!' };
    return { grade: '재도전', color: '#F59E0B', emoji: '💪', label: '다시 도전해봐요!' };
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const q = questions[currentQ];
  const allAnswered = answers.every(a => a !== null);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="bg-card rounded-2xl p-5 max-w-md mx-4 shadow-2xl w-full max-h-[calc(100dvh-1.5rem)] overflow-auto" onClick={e => e.stopPropagation()}>
        {state === 'intro' && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">{quizTitle}</h3>
              <button onClick={onClose} aria-label="닫기" className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={20} /></button>
            </div>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>{quizIntro}</p>
              <div>
                <p className="mb-1.5 font-semibold text-foreground">어떤 주제를 풀까요?</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUIZ_TOPICS.map(t => (
                    <button key={t.id} type="button" aria-pressed={topic === t.id} disabled={!!counts && counts[t.id] === 0} onClick={() => setTopic(t.id)}
                      className={`chip justify-center disabled:opacity-40 ${topic === t.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                      {t.label}{counts ? ` (${counts[t.id]})` : ''}
                    </button>
                  ))}
                </div>
              </div>
              <p>📝 고른 주제에서 <strong className="text-foreground">{counts ? Math.min(10, counts[topic]) : 10}문제</strong>가 나와요 (OX, 고르기)</p>
              <p>⏱️ 제한시간 <strong className="text-foreground">10분</strong></p>
              <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                <p className="font-semibold text-foreground">등급 기준 (10문제일 때)</p>
                <p>🏆 <strong>S</strong> 9개부터 · 🎖️ <strong>A</strong> 7개부터 · 👍 <strong>B</strong> 5개부터</p>
              </div>
            </div>
            <button
              onClick={() => startQuiz()}
              className="mt-4 w-full px-4 py-3 rounded-lg bg-primary text-primary-foreground font-bold text-base hover:opacity-90 transition-opacity cursor-pointer"
            >
              퀴즈 시작! 🚀
            </button>
          </>
        )}

        {state === 'playing' && q && (
          <>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold px-2.5 py-1 rounded-full bg-destructive/10 text-destructive">{currentQ + 1}/{questions.length}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Clock size={14} />
                  {formatTime(elapsed)}
                </span>
                <button onClick={() => { if (timerRef.current) clearInterval(timerRef.current); setState('intro'); }} className="text-xs text-muted-foreground hover:text-foreground cursor-pointer px-2 py-1 rounded bg-muted">종료</button>
                <button onClick={onClose} aria-label="닫기" className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={18} /></button>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-muted/30 border-l-4 border-primary mb-4">
              <h4 className="text-lg font-bold text-foreground leading-relaxed">{q.question}</h4>
            </div>

            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const selected = answers[currentQ] === i;
                return (
                  <button
                    key={i}
                    onClick={() => selectAnswer(i)}
                    aria-pressed={selected}
                    className="w-full text-left p-3 min-h-[3rem] rounded-lg border-2 transition-all cursor-pointer text-base font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    style={{
                      borderColor: selected ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                      backgroundColor: selected ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                      color: selected ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                    }}
                  >
                    {q.type === 'choice' ? `${i + 1}) ` : ''}{opt}
                    {selected && <span className="ml-1 font-bold">✓ (선택함)</span>}
                  </button>
                );
              })}
            </div>

            {/* Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-y-3 mt-4">
              <button
                onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
                disabled={currentQ === 0}
                className="text-sm font-bold px-4 min-h-[2.75rem] rounded-lg bg-muted text-muted-foreground cursor-pointer disabled:opacity-30"
              >
                ← 이전
              </button>
              <div className="order-first grid w-full grid-cols-5 gap-1.5">
                {questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentQ(i)}
                    aria-label={`${i + 1}번 문제로 이동${answers[i] !== null ? ' (답 고름)' : ' (아직 안 고름)'}`}
                    aria-current={i === currentQ}
                    className="h-11 rounded-lg text-sm font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    style={{
                      backgroundColor: answers[i] !== null ? 'hsl(var(--primary))' : i === currentQ ? 'hsl(var(--accent))' : 'hsl(var(--muted))',
                      outline: i === currentQ ? '3px solid hsl(var(--foreground))' : 'none',
                      color: answers[i] !== null ? 'white' : 'hsl(var(--foreground))',
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              {currentQ < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQ(currentQ + 1)}
                  className="text-sm font-bold px-4 min-h-[2.75rem] rounded-lg bg-primary text-primary-foreground cursor-pointer"
                >
                  다음 →
                </button>
              ) : (
                <button
                  onClick={finishQuiz}
                  disabled={!allAnswered}
                  className="text-sm font-bold px-4 min-h-[2.75rem] rounded-lg bg-primary text-primary-foreground cursor-pointer disabled:opacity-50"
                >
                  제출 ✓
                </button>
              )}
            </div>
          </>
        )}

        {state === 'result' && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">📊 결과 리포트</h3>
              <button onClick={onClose} aria-label="닫기" className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={20} /></button>
            </div>

            <div className="text-center mb-4">
              <div
                className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${getGrade().grade.length > 1 ? 'text-xl' : 'text-3xl'} whitespace-nowrap font-black mb-2`}
                style={{ backgroundColor: getGrade().color + '20', color: getGrade().color }}
              >
                <span aria-hidden="true">{getGrade().grade}</span>
                <span className="sr-only">{getGrade().grade} 등급</span>
              </div>
              <p className="text-sm text-muted-foreground">{getGrade().emoji} {getGrade().label}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-lg font-bold text-foreground">{score}/{questions.length}</p>
                <p className="text-xs text-muted-foreground">정답</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-lg font-bold text-foreground">{formatTime(elapsed)}</p>
                <p className="text-xs text-muted-foreground">소요시간</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-lg font-bold" style={{ color: getGrade().color }}>{getGrade().grade}</p>
                <p className="text-xs text-muted-foreground">등급</p>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-auto">
              {questions.map((q, i) => {
                const correct = answers[i] === q.answer;
                return (
                  <div key={q.id} className={`p-2.5 rounded-lg border text-xs ${correct ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <div className="flex items-start gap-1.5">
                      {correct ? <CheckCircle size={14} aria-hidden="true" className="text-green-600 flex-shrink-0 mt-0.5" /> : <XCircle size={14} aria-hidden="true" className="text-red-500 flex-shrink-0 mt-0.5" />}
                      <span className="sr-only">{correct ? '정답' : '오답'}</span>
                      <div>
                        <p className="font-medium text-foreground">{q.question}</p>
                        {!correct && <p className="text-red-600 mt-0.5">정답: {q.options[q.answer]}</p>}
                        <p className="text-muted-foreground mt-0.5">{q.explanation}</p>
                        {(() => {
                          const related = findRelatedPlace(q, isGrade4 ? 4 : 3);
                          if (!related || !onPlaceSelect || !onContentSelect) return null;
                          return (
                            <button type="button" className="btn-soft mt-1.5 text-sm"
                              onClick={() => related.place ? onPlaceSelect(related.place) : onContentSelect(related.content!)}>
                              📍 {related.name} 지도에서 보기
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {score < questions.length && (
              <button type="button" className="btn-soft mt-4 w-full justify-center" onClick={() => startQuiz(questions.filter((q, i) => answers[i] !== q.answer))}>
                틀린 문제만 다시 풀기
              </button>
            )}
            <button
              onClick={() => startQuiz()}
              className="mt-2 w-full px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              다시 도전! 🔄
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default QuizPopup;
