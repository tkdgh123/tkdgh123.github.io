// 외운 카드 표시(이 기기에만 저장)와 그림 크게 보기
const KEY = "ai-final-known";
const boxes = [...document.querySelectorAll(".card input")];
const known = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
const count = document.querySelector("#count");

function showCount() {
  count.textContent = `외운 것 ${boxes.filter((box) => box.checked).length} / ${boxes.length}`;
}

boxes.forEach((box) => {
  const id = box.closest(".card").id;
  box.checked = known.has(id);
  box.addEventListener("change", () => {
    if (box.checked) known.add(id);
    else known.delete(id);
    localStorage.setItem(KEY, JSON.stringify([...known]));
    showCount();
  });
});
showCount();

const viewer = document.querySelector("dialog");
document.querySelectorAll(".shots button").forEach((button) => {
  button.addEventListener("click", () => {
    const picture = button.querySelector("img");
    viewer.querySelector("img").src = picture.src;
    viewer.querySelector("img").alt = picture.alt;
    viewer.showModal();
  });
});
viewer.addEventListener("click", () => viewer.close());
