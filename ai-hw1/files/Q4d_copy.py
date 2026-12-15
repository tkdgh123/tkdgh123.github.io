"""
Introduction to Artificial Intelligence — Assignment 1: Search on the Extended Romania Map
=========================================================================================

학번(Student ID): 20261683    이름(Name): 김창식

[AI 사용 내역]
  - 사용한 도구: Claude Code (모델 Claude Opus 5.5)
  - 주요 프롬프트:
      1) "과제 문서의 공통 규칙 표와 starter code를 읽고 6개 함수를 규칙대로 구현해 줘.
          BFS는 생성 시 goal test, UCS/Greedy/A*는 pop 시 goal test에 reached는 새 경로가 더 쌀 때(<)만 갱신,
          DFS/IDS는 reached 없이 IS-CYCLE만, IDS는 depth >= l 이면 cutoff, 동점은 먼저 들어간 노드 먼저(FIFO)."
      2) "UCS/Greedy/A*는 best_first_search 하나에 f만 바꿔 넘기고, DFS와 IDS는 depth_limited_search 하나로 만들어 줘."
      3) "규칙만 보고 따로 짠 코드로 트리와 결과를 다시 뽑아 비교해 줘. 슬라이드식 cutoff(depth > l), <= 갱신,
          생성 시 goal test처럼 흔히 틀리는 경우를 넣으면 결과가 어떻게 달라지는지도 보여 줘."
  - 결과 확인: 실행해서 6개 알고리즘의 경로가 모두 서로 다른지(문서 힌트) 확인하고,
               따로 짠 추적 코드의 경로·비용·확장 수와 같은지 대조함.

[과제 규칙 — 반드시 지킬 것]
  1. 그래프 데이터(ROADS, H)와 Node / expand() / is_cycle() / print_result()는 수정하지 마시오.
     Q4(d), Q5를 코드로 확인할 때는 복사본에서 값을 바꾸고, 제출 파일은 원래 값 그대로 둔다.
  2. expand()는 이웃 도시를 "알파벳 순"으로 생성한다. 생성된 순서대로 frontier에 넣으시오.
       - BFS            : FIFO queue  (collections.deque)
       - DFS, IDS       : LIFO stack  (list.append / list.pop)  → 알파벳 '마지막' 도시가 먼저 pop 된다
       - UCS, Greedy, A*: priority queue (heapq).  우선순위가 같으면 먼저 들어간 노드가 먼저 나온다(FIFO).
  3. 강의 슬라이드의 pseudocode를 따를 것. 단, IDS의 cutoff만 슬라이드(DEPTH(node) > l)와 다르다.
       - BFS            : 노드를 "생성할 때" goal test (early goal test), reached 집합 사용
       - UCS/Greedy/A*  : BEST-FIRST-SEARCH. 노드를 "pop할 때" goal test.
                          reached 테이블은 새 경로가 "더 쌀 때(<)"만 갱신하고 frontier에 추가.
       - DFS            : DEPTH-LIMITED-SEARCH(l = ∞). reached 없음. pop할 때 goal test,
                          IS-CYCLE(현재 경로 상의 조상과 같은 도시인지)로 사이클만 검사.
       - IDS            : l = 0, 1, 2, ... 로 DEPTH-LIMITED-SEARCH 반복.
                          depth가 l인 노드는 goal test는 하지만 확장(expand)하지 않는다(cutoff).
  4. 각 함수는 목표 노드(Node)를 반환하고, 실패하면 None을 반환하시오.
  5. 외부 라이브러리 금지 (표준 라이브러리 heapq, collections, itertools, math 는 허용).
"""

import heapq
import itertools
import math
from collections import deque

# ---------------------------------------------------------------------------
# State graph: (city A, city B, action cost).  Roads are two-way.
# ---------------------------------------------------------------------------
ROADS = [
    ("Arad", "Zerind", 75), ("Arad", "Sibiu", 140), ("Arad", "Timisoara", 118),
    ("Zerind", "Oradea", 71), ("Oradea", "Sibiu", 151),
    ("Timisoara", "Lugoj", 111), ("Lugoj", "Mehadia", 158), ("Mehadia", "Drobeta", 75),
    ("Drobeta", "Craiova", 120), ("Craiova", "Rimnicu Vilcea", 146), ("Craiova", "Pitesti", 138),
    ("Sibiu", "Fagaras", 99), ("Sibiu", "Rimnicu Vilcea", 80), ("Rimnicu Vilcea", "Pitesti", 97),
    ("Fagaras", "Bucharest", 211), ("Pitesti", "Bucharest", 101),
    ("Bucharest", "Giurgiu", 90), ("Bucharest", "Urziceni", 85),
    ("Urziceni", "Hirsova", 98), ("Hirsova", "Eforie", 86),
    ("Urziceni", "Vaslui", 142), ("Vaslui", "Iasi", 92), ("Iasi", "Neamt", 87),
    # new towns and roads
    ("Sibiu", "Brasov", 143), ("Fagaras", "Brasov", 66),
    ("Brasov", "Ploiesti", 110), ("Ploiesti", "Bucharest", 60), ("Ploiesti", "Urziceni", 70),
    ("Fagaras", "Targoviste", 102), ("Targoviste", "Bucharest", 77), ("Pitesti", "Targoviste", 48),
]

# Heuristic h(n): straight-line distance to Bucharest
H = {
    "Arad": 366, "Brasov": 150, "Bucharest": 0, "Craiova": 160, "Drobeta": 242,
    "Eforie": 161, "Fagaras": 176, "Giurgiu": 77, "Hirsova": 151, "Iasi": 226,
    "Lugoj": 244, "Mehadia": 241, "Neamt": 234, "Oradea": 380, "Pitesti": 100,
    "Ploiesti": 55, "Rimnicu Vilcea": 193, "Sibiu": 253, "Targoviste": 75,
    "Timisoara": 329, "Urziceni": 80, "Vaslui": 199, "Zerind": 374,
}

START, GOAL = "Lugoj", "Bucharest"

GRAPH = {}
for a, b, c in ROADS:
    GRAPH.setdefault(a, {})[b] = c
    GRAPH.setdefault(b, {})[a] = c


class Node:
    """A search-tree node: state, parent, path cost g, depth."""

    def __init__(self, state, parent=None, step_cost=0):
        self.state = state
        self.parent = parent
        self.path_cost = (parent.path_cost if parent else 0) + step_cost
        self.depth = (parent.depth + 1) if parent else 0

    def path(self):
        node, out = self, []
        while node is not None:
            out.append(node.state)
            node = node.parent
        return out[::-1]

    def __repr__(self):
        return f"Node({self.state}, g={self.path_cost})"


def expand(node):
    """EXPAND: yield child nodes in ALPHABETICAL order of the neighbouring city."""
    for s in sorted(GRAPH[node.state]):
        yield Node(s, node, GRAPH[node.state][s])


def is_cycle(node):
    """IS-CYCLE: True if node.state already appears among node's ancestors."""
    p = node.parent
    while p is not None:
        if p.state == node.state:
            return True
        p = p.parent
    return False


# ---------------------------------------------------------------------------
# TODO: implement the six search algorithms below.
# ---------------------------------------------------------------------------
def breadth_first_search(start, goal):
    node = Node(start)
    if node.state == goal:
        return node
    frontier = deque([node])          # FIFO queue
    reached = {start}
    while frontier:
        node = frontier.popleft()
        for child in expand(node):
            s = child.state
            if s == goal:                 # early goal test (생성할 때)
                return child
            if s not in reached:
                reached.add(s)
                frontier.append(child)
    return None


def best_first_search(start, goal, f):
    node = Node(start)
    count = itertools.count()             # f가 같으면 먼저 들어간 노드가 먼저 나오게
    frontier = [(f(node), next(count), node)]
    reached = {start: node}
    while frontier:
        node = heapq.heappop(frontier)[2]
        if node.state == goal:            # late goal test (pop할 때)
            return node
        for child in expand(node):
            s = child.state
            if s not in reached or child.path_cost < reached[s].path_cost:
                reached[s] = child
                heapq.heappush(frontier, (f(child), next(count), child))
    return None


def uniform_cost_search(start, goal):
    return best_first_search(start, goal, lambda n: n.path_cost)


def depth_limited_search(start, goal, limit=math.inf):
    frontier = [Node(start)]              # LIFO stack
    result = None                         # failure
    while frontier:
        node = frontier.pop()
        if node.state == goal:
            return node
        if node.depth >= limit:           # 과제 규칙: depth = l 이면 확장하지 않음
            result = "cutoff"
        elif not is_cycle(node):
            for child in expand(node):
                frontier.append(child)
    return result


def depth_first_search(start, goal):
    return depth_limited_search(start, goal)


def iterative_deepening_search(start, goal):
    for limit in itertools.count():
        result = depth_limited_search(start, goal, limit)
        if result != "cutoff":
            return result


def greedy_best_first_search(start, goal):
    return best_first_search(start, goal, lambda n: H[n.state])


def astar_search(start, goal):
    return best_first_search(start, goal, lambda n: n.path_cost + H[n.state])


# ---------------------------------------------------------------------------
def print_result(name, node):
    if node is None:
        print(f"{name:<8}: failure")
    else:
        print(f"{name:<8}: {' -> '.join(node.path())}  (cost = {node.path_cost}, depth = {node.depth})")


if __name__ == "__main__":
    print_result("BFS", breadth_first_search(START, GOAL))
    print_result("UCS", uniform_cost_search(START, GOAL))
    print_result("DFS", depth_first_search(START, GOAL))
    print_result("IDS", iterative_deepening_search(START, GOAL))
    print_result("Greedy", greedy_best_first_search(START, GOAL))
    print_result("A*", astar_search(START, GOAL))
