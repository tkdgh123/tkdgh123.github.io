// 읽은 책 체크를 이 기기에 저장하고 머리의 읽은 권수를 맞춘다.
const STORE_KEY = "millie-books-read";
const boxes = document.querySelectorAll(".read input");
const readCount = document.getElementById("readCount");

let read = new Set();
try { read = new Set(JSON.parse(localStorage.getItem(STORE_KEY) || "[]")); } catch (e) {}

function update() {
  readCount.textContent = read.size;
  localStorage.setItem(STORE_KEY, JSON.stringify([...read]));
}

boxes.forEach(box => {
  box.checked = read.has(box.dataset.id);
  box.addEventListener("change", () => {
    box.checked ? read.add(box.dataset.id) : read.delete(box.dataset.id);
    update();
  });
});
readCount.textContent = read.size;
