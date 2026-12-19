DROP POLICY IF EXISTS "Public read quiz_questions" ON public.quiz_questions;

CREATE POLICY "Public read quiz_questions"
  ON public.quiz_questions
  FOR SELECT
  TO anon, authenticated
  USING (
    grade IN ('3', '4')
    AND type IN ('ox', 'choice')
  );