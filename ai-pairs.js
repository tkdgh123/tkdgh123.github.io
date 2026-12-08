// 영어 글과 그 번역을 문장끼리 짝짓는다.
// 인공지능입문 복습 노트(ai.html)의 카드 원문 칸, 퀴즈, 오답노트와 시험길(exam-path/), 원정(road2/)의 퀴즈가 같이 쓴다.
// 화면에는 영어 한 문장, 그 아래 그 문장의 번역이 온다.
//
// 자료를 쓸 때: 영어가 두 문장이면 번역도 두 문장으로 쓴다. 문장 수가 다르면 나누지 못하고 통째로 한 짝이 된다.

// 문장 끝: 낱자나 닫는 괄호, 대문자 줄임말(BFS.), 변수 이름 한 글자(for D.), 값으로 끝나는 수(= 1. 0.8.) 뒤의 마침표.
// "1. 첫 항목" 같은 번호는 앞에 글이 없거나 문장 부호 바로 뒤라서 걸리지 않는다
const EN_END = /(?<!\b(?:a\.k\.a|e\.g|i\.e|vs|etc|cf|pp|Vol|No|Fig|Eq)\.)(?<=(?:[a-zα-ω)\]}²³ⁿᵗ₀-₉]|[A-Z]{2}|[^A-Za-z.][A-Z]|[^\s.!?:;]\s?\d|\.\d)(?:<\/\w+>|["”'’)\]])*[.!?](?:<\/\w+>|["”'’)\]])*)\s+(?=(?:[—→]\s+)?(?:<\w+>)*[A-Z"“(\[0-9])/;
const KO_END = /(?<=(?:[가-힣a-zA-Zα-ω)\]}%₀-₉]|[^\s.!?:;]\s?\d|\.\d)(?:<\/\w+>|["”'’)\]])*[.!?](?:<\/\w+>|["”'’)\]])*)\s+(?=\S)/;

// 이보다 짧은 말("No.", "Driving.", "(one word)")은 앞 문장에 붙여 둔다. 물음("What is it?")은 짧아도 제 줄에 둔다
const TINY = 12;

// 태그를 뺀 글자
const bare = (text) => text.replace(/<[^>]+>/g, "");

const unclosed = (text) => (text.match(/\(/g) || []).length > (text.match(/\)/g) || []).length;

// 괄호가 열린 채로 끝난 조각은 다음 조각과 다시 잇는다(괄호 안 마침표에서 끊지 않게)
function cutOutsideParens(text, splitter) {
  const pieces = [];
  text.split(splitter).forEach((piece) => {
    const last = pieces.length - 1;
    if (pieces.length && unclosed(pieces[last])) pieces[last] += " " + piece;
    else pieces.push(piece);
  });
  return pieces;
}

// 영어와 번역을 각자의 규칙으로 자른다. 조각 수가 같을 때만 차례대로 짝짓고, 다르면 자르기 전 글을 한 짝으로 돌려준다
function cutBoth(en, ko, enSplitter, koSplitter) {
  const enPieces = cutOutsideParens(en, enSplitter);
  const koPieces = cutOutsideParens(ko, koSplitter);
  if (enPieces.length !== koPieces.length) return [[en.trim(), ko.trim()]];
  return enPieces.map((piece, i) => [piece.trim(), koPieces[i].trim()]);
}

// [영어, 번역] 한 쌍을 문장마다 [영어 문장, 번역 문장] 짝으로 나눈다
function sentencePairs([en, ko]) {
  const pairs = [];
  cutBoth(en, ko, EN_END, KO_END).forEach((pair) => {
    const last = pairs[pairs.length - 1];
    const text = bare(pair[0]);
    if (last && text.length < TINY && !text.endsWith("?")) {
      last[0] += " " + pair[0];
      last[1] += " " + pair[1];
    } else {
      pairs.push(pair);
    }
  });
  return pairs;
}
