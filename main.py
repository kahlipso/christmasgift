import pygame
import asyncio
import random
import math

WIDTH = 1280
HEIGHT = 720

BLACK = (0, 0, 0)
PINK = (255, 150, 200)

GROUND_PARTICLE_COUNT = 4000
STARS_PARTICLE_COUNT = 1200
HEART_PARTICLE_COUNT = 500
SNOW_PARTICLE_COUNT = 150

SPARKLE_PARTICLE_COUNT = 300
SPARKLE_MIN_SPEED = 0.0005
SPARKLE_MAX_SPEED = 0.002
TRAIL_LENGTH = 10
TRAIL_SPACING = 0.002

TREE_PARTICLE_COUNT = 4000
TREE_TURNS = 8
TREE_RAD = 200
TREE_HEIGHT = 300

LEAF_PARTICLE_COUNT = 8000

HEART_SCALE = 25
HEART_OFFSET = TREE_HEIGHT + 25

FOCAL_LENGTH = 400
CAMERA_DISTANCE = 600
CAMERA_SPEED = 0.003
CAMERA_PITCH = -10

def generate_leaves():
  particles = []

  for _ in range(LEAF_PARTICLE_COUNT):
    # slightly bias toward lower/middle regions
    t = 1 - random.random() ** (1 / 3)

    y = -TREE_HEIGHT + t * (2 * TREE_HEIGHT)
    base_radius = (TREE_RAD * 1.2) * (1 - t)

    # mostly outer body, some inside fill
    radius = base_radius * random.uniform(0.35, 1.0)
    radius += random.uniform(-0.1, 0.1) * base_radius
    radius = max(0, radius)

    angle = random.uniform(0, math.tau)

    x = radius * math.cos(angle)
    z = radius * math.sin(angle)

    color = (
      255,
      random.randint(175, 200),
      random.randint(200, 245)
    )

    particles.append((x, y, z, color))

  return particles

def generate_sparkles():
  sparkles = []

  for _ in range(SPARKLE_PARTICLE_COUNT):
    t = random.random()
    speed = random.uniform(SPARKLE_MIN_SPEED, SPARKLE_MAX_SPEED)
    offset = random.uniform(5, 15)

    sparkles.append([t, speed, offset])

  return sparkles

def generate_snow():
  snow = []

  for _ in range(SNOW_PARTICLE_COUNT):
    x = random.uniform(0, WIDTH)
    y = random.uniform(0, HEIGHT)

    speed = random.uniform(0.5, 2)
    size = random.randint(1, 3)

    snow.append([x, y, speed, size])

  return snow

def generate_heart():
  particles = []

  while len(particles) < HEART_PARTICLE_COUNT:
    x = random.uniform(-1.5, 1.5)
    y = random.uniform(-1.5, 1.5)

    f = (x**2 + y**2 - 1)**3 - x**2 * y**3

    if f <= 0:
      x = x * HEART_SCALE
      y = y * HEART_SCALE + HEART_OFFSET
      z = random.uniform(-4, 4)

      color = (
        255,
        random.randint(100, 220),
        random.randint(180, 255)
      )
      particles.append((x, y, z, color))

  return particles

def generate_stars():
  stars = []

  for _ in range(STARS_PARTICLE_COUNT):
    angle = random.uniform(0, math.tau)
    radius = random.uniform(TREE_RAD + 100, TREE_RAD + 300)

    x = radius * math.cos(angle)
    z = radius * math.sin(angle)
    y = random.uniform(-400, 400)

    brightness = random.randint(50, 200)
    color = (brightness, brightness, brightness)

    stars.append((x, y, z, color))

  return stars


def generate_ground():
  particles = []

  for i in range(GROUND_PARTICLE_COUNT):
    radii = [
      TREE_RAD + 20,
      TREE_RAD + 80,
      TREE_RAD + 150
    ]

    radius = radii[random.randint(0,2)]
    radius += random.uniform(-20, 20)
    angle = random.uniform(0, math.tau)

    x = radius * math.cos(angle)
    y = -TREE_HEIGHT
    z = radius * math.sin(angle)

    color = (
      random.randint(210, 225),
      random.randint(210, 225),
      random.randint(210, 255)
    )

    particles.append((x, y, z, color))

  return particles

def generate_tree():
    particles = []

    for _ in range(TREE_PARTICLE_COUNT):
      t = 1 - math.sqrt(random.random())

      angle = t * TREE_TURNS * math.tau
      radius = (TREE_RAD) * (1 - t)
      radius += random.uniform(-30, 30)
      radius = max(0, radius)

      x = radius * math.cos(angle)
      z = radius * math.sin(angle)
      y = -TREE_HEIGHT + t * (2 * TREE_HEIGHT)

      color = (
        255,
        random.randint(210, 235),
        random.randint(230, 230)
      )

      particles.append((x, y, z, color))

    return particles;

def adjust_brightness(color, z):
  depth = CAMERA_DISTANCE + z

  factor = CAMERA_DISTANCE / max(20, depth)
  factor = max(0.3, min(1.2, factor))

  return (
    min(255, int(color[0] * factor)),
    min(255, int(color[1] * factor)),
    min(255, int(color[2] * factor))
  )

def create_glow(radius, color):
  surface = pygame.Surface(
    (radius * 2 + 1, radius * 2 + 1)
  )
  surface.fill(BLACK)

  for r in range(radius, 0, -1):
    intensity = (1 - r / radius) ** 2

    glow_color = (
      int(color[0] * intensity),
      int(color[1] * intensity),
      int(color[2] * intensity)
    )

    pygame.draw.circle(
      surface, glow_color, (radius, radius), r
    )

  return surface

def project(x, y, z):
   depth = CAMERA_DISTANCE + z

   if depth <= 0:
      return None

   scale = FOCAL_LENGTH / depth
   screen_x = WIDTH / 2 + x * scale
   screen_y = HEIGHT / 2 - y * scale

   return int(screen_x), int(screen_y)

def rotate_x(x, y, z, angle):
   new_y = y * math.cos(angle) - z * math.sin(angle)
   new_z = y * math.sin(angle) + z * math.cos(angle)

   return x, new_y, new_z

def rotate_y(x, y, z, angle):
    new_x = x * math.cos(angle) + z * math.sin(angle)
    new_z = -x * math.sin(angle) + z * math.cos(angle)

    return new_x, y, new_z

async def main():
  pygame.init()
  screen = pygame.display.set_mode((WIDTH, HEIGHT))
  pygame.display.set_caption("Starlight")

  clock = pygame.time.Clock()
  particles = generate_ground() + generate_leaves()
  tree = generate_tree()
  stars = generate_stars()
  heart = generate_heart()
  snow = generate_snow()
  sparkles = generate_sparkles()
  running = True

  rotation = 0
  glow = create_glow(6, (50, 15, 35))
  pitch = math.radians(CAMERA_PITCH)
  while running:
    for event in pygame.event.get():
      if event.type == pygame.QUIT:
        running = False

    rotation += CAMERA_SPEED
    screen.fill(BLACK)

    for sparkle in sparkles:
      sparkle[0] -= sparkle[1]
      if sparkle[0] < 0:
        sparkle[0] = 1

      t = sparkle[0]
      offset = sparkle[2]

      for i in reversed(range(TRAIL_LENGTH)):
        trail_t = t + i * TRAIL_SPACING

        if trail_t > 1:
          continue

        radius = TREE_RAD * (1 - trail_t) + offset
        angle = trail_t * TREE_TURNS * math.tau

        x = radius * math.cos(angle)
        z = radius * math.sin(angle)
        y = -TREE_HEIGHT + trail_t * (2 * TREE_HEIGHT)

        progress = i / max(1, TRAIL_LENGTH - 1)
        brightness = int(255 * (1 - progress))

        if brightness == 0:
          continue

        color = (
          brightness,
          brightness,
          brightness
        )

        rx, ry, rz = rotate_y(x, y, z, rotation)
        rx, ry, rz = rotate_x(rx, ry, rz, pitch)

        position = project(rx, ry, rz)

        if position is not None:
          size = 2 if i == 0 else 1

          pygame.draw.circle(
            screen, color, position, size
          )

    #snow flakes
    for flake in snow:
      flake[1] += flake[2]

      if flake[1] > HEIGHT:
          flake[1] = 0
          flake[0] = random.uniform(0, WIDTH)

      pygame.draw.circle(
          screen,
          (255, 255, 255),
          (int(flake[0]), int(flake[1])),
          flake[3]
      )

    #stars background
    for x, y, z, color in stars:
      rx, ry, rz = rotate_y(x, y, z, rotation)
      rx, ry, rz = rotate_x(
        rx, ry, rz, math.radians(CAMERA_PITCH)
      )

      position = project(rx, ry, rz)

      if position is not None:
          pygame.draw.circle(screen, color, position, 1)

    #heart at top
    time = pygame.time.get_ticks() / 1000
    pulse = 1 + 0.08 * math.sin(time * 5)
    for x, y, z, color in heart:
      hx = x * pulse
      hy = (y - HEART_OFFSET) * pulse + HEART_OFFSET
      hz = z * pulse

      rx, ry, rz = rotate_x(
        hx, hy, hz, math.radians(CAMERA_PITCH)
      )

      position = project(rx, ry, rz)

      if position is not None:
        pygame.draw.circle(screen, color, position, 1)

    for x, y, z, color in tree:
      rx, ry, rz = rotate_y(x, y, z, rotation)
      rx, ry, rz = rotate_x(rx, ry, rz, pitch)

      position = project(rx, ry, rz)

      if position is not None:
        screen.blit(
          glow,
          (position[0] - 6, position[1] - 6),
          special_flags=pygame.BLEND_RGB_ADD
        )

        pygame.draw.circle(screen, color, position, 1)

    for x, y, z, color in particles:
      rx, ry, rz = rotate_y(x, y, z, rotation)
      rx, ry, rz = rotate_x(rx, ry, rz, math.radians(CAMERA_PITCH))
      position = project(rx, ry, rz)

      if position is not None:
        adjusted_color = adjust_brightness(color, rz)
        pygame.draw.circle(screen, adjusted_color, position, 1)

    pygame.display.flip()
    clock.tick(60)
    await asyncio.sleep(0)

  pygame.quit()

if __name__ == "__main__":
  asyncio.run(main())