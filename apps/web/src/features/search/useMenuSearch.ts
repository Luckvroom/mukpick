import { useNavigate } from 'react-router-dom';
import { useUiStore } from '../../app/uiStore';
import { newSeed } from '../../domain/randomDishes';

/**
 * 냉장고 재료와 고른 음식 구분으로 메뉴를 찾으러 간다. '어떤 음식이 당기세요?' 와 휴대폰의 아래 고정 버튼이 함께 쓴다.
 * 돌려주는 값: 찾을 수 없을 때의 안내 글(찾으러 갔으면 빈 글)
 */
export function useMenuSearch() {
  const { cats, random } = useUiStore();
  const navigate = useNavigate();
  return (fridgeCount: number): string => {
    if (fridgeCount === 0) return '냉장고에 재료를 하나 이상 넣어 주세요.';
    if (!random && cats.length === 0) return '음식 구분을 하나 이상 골라 주세요.';
    // 랜덤은 구분을 가리지 않고 전체 메뉴에서 뽑는다. 씨앗을 주소에 넣어 같은 목록이 유지되게 한다
    navigate(random ? `/results?random=${newSeed()}` : `/results?cats=${cats.join(',')}`);
    return '';
  };
}
