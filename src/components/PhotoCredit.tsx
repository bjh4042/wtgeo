import { getPhotoCredit } from '@/data/photos';

/** 앱에 넣어 둔 사진의 찍은 사람과 사용 조건. 관리자가 넣은 사진에는 나오지 않는다. */
const PhotoCredit = ({ url, label = '사진' }: { url?: string; label?: string }) => {
  const credit = getPhotoCredit(url);
  if (!credit) return null;
  return (
    <a href={credit.page} target="_blank" rel="noopener noreferrer" title={`${credit.by} (${credit.license}) · 크기를 줄여 썼어요`}
      className="block truncate bg-muted px-3 py-1.5 text-xs text-muted-foreground hover:underline">
      {label}: {credit.note && `${credit.note} · `}{credit.by} ({credit.license})
    </a>
  );
};

export default PhotoCredit;
