/** 링크를 다른 사람에게 보낸다. 휴대폰은 공유 창(카톡 등), 컴퓨터는 링크 복사. 사용자에게 보일 안내 글을 돌려준다 */
export async function shareLink({ title, text, url }: { title: string; text: string; url: string }): Promise<string> {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return ''; } catch (e) {
      if ((e as Error).name === 'AbortError') return '';
    }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return '링크를 복사했어요. 카톡이나 메시지에 붙여 넣어 보내세요.'; } catch {
    return '공유할 수 없어요. 주소창의 링크를 복사해 주세요.';
  }
}
