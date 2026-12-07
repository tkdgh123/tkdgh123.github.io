import pygame

WHITE = (255, 255, 255)
RED = (232, 71, 63)

pygame.init()
screen = pygame.display.set_mode((640, 360))
clock = pygame.time.Clock()

x = 0
running = True
while running:
    # 입력
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    # 갱신
    x = x + 3
    if x > 640:
        x = -40
    # 그리기
    screen.fill(WHITE)
    pygame.draw.rect(screen, RED, (x, 160, 40, 40))
    pygame.display.flip()
    # 기다리기
    clock.tick(60)

pygame.quit()
