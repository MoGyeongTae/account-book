/*
 * 세션 번호. 체험 시작·종료, 실제 로그인처럼 데이터의 주인이 바뀔 때마다 1씩 는다.
 * 이전 세션에서 시작한 요청이 늦게 끝나 새 세션의 캐시·토큰·목업을 건드리지 않게 하는 데 쓴다.
 */
let epoch = 0;

export function getSessionEpoch() {
  return epoch;
}

export function startNewSessionEpoch() {
  epoch += 1;
}

/**
 * 시작할 때의 세션이 이미 끝났으면 영원히 끝나지 않는다.
 * 실패로 끝내면 mutation의 onError(낙관적 갱신 되돌리기 등)가 이전 세션의 데이터를 새 캐시에
 * 써 넣을 수 있어서, 성공도 실패도 알리지 않고 버린다.
 */
export async function holdIfStale(startedEpoch: number): Promise<void> {
  if (startedEpoch !== epoch) await new Promise<never>(() => {});
}
