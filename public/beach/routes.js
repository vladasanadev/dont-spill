// Both lanes start at the surf and rejoin before the intake kiosk.
const lanes = {
  boardwalk: [
    [0, -2],
    [-2.8, 4],
    [-2.8, 18],
  ],
  shelter: [
    [0, -2],
    [7.5, 0.5],
    [12, 4.5],
    [12, 11],
    [9.5, 16.3],
    [3, 18],
    [-2.8, 18],
  ],
};

export const routeNames = {
  boardwalk: 'Exposed boardwalk',
  shelter: 'Sheltered path',
  mixed: 'Both routes',
  beach: 'Open beach',
};

const segments = Object.fromEntries(
  Object.entries(lanes).map(([name, points]) => [
    name,
    points.slice(1).map(([x, z], i) => {
      const [ax, az] = points[i];
      const dx = x - ax,
        dz = z - az,
        length = Math.hypot(dx, dz);
      return { x: ax, z: az, dx: dx / length, dz: dz / length, length };
    }),
  ]),
);

function distanceToLane(x, z, lane) {
  let best = Infinity;
  for (const edge of segments[lane]) {
    const px = x - edge.x,
      pz = z - edge.z;
    const along = Math.max(0, Math.min(edge.length, px * edge.dx + pz * edge.dz));
    best = Math.min(best, Math.hypot(px - along * edge.dx, pz - along * edge.dz));
  }
  return best;
}

export function laneAt(x, z) {
  if (x < -5 || x > 15 || z < -3.4 || z > 19.7) return 'beach';
  const board = distanceToLane(x, z, 'boardwalk');
  const shelter = distanceToLane(x, z, 'shelter');
  if (board < 1.85 && board <= shelter) return 'boardwalk';
  if (shelter < 1.95) return 'shelter';
  return 'beach';
}

export function traveledRoute({ boardwalk, shelter }) {
  if (Math.max(boardwalk, shelter) < 5) return 'beach';
  if (Math.min(boardwalk, shelter) > 5 && Math.min(boardwalk, shelter) > Math.max(boardwalk, shelter) * 0.35)
    return 'mixed';
  return boardwalk > shelter ? 'boardwalk' : 'shelter';
}

export function buildRoutes(game, T) {
  const group = new T.Group();
  group.name = 'Shore delivery routes';
  const blocks = [];
  const ground = (x, z) => game.player.groundAt(x, z);
  function block(x, y, z, w, h, d, yaw, color, slope = 0) {
    blocks.push({ x, y, z, w, h, d, yaw, color, slope });
  }
  function bar(x1, z1, x2, z2, height, width, thick, color) {
    const y1 = ground(x1, z1) + height,
      y2 = ground(x2, z2) + height;
    const dx = x2 - x1,
      dz = z2 - z1,
      flat = Math.hypot(dx, dz);
    block(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      (z1 + z2) / 2,
      width,
      thick,
      Math.hypot(flat, y2 - y1),
      Math.atan2(dx, dz),
      color,
      -Math.atan2(y2 - y1, flat),
    );
  }
  for (const [name, edges] of Object.entries(segments)) {
    const board = name === 'boardwalk';
    for (const edge of edges) {
      const { x, z, dx, dz, length } = edge;
      const at = (along, side = 0) => [x + dx * along + dz * side, z + dz * along - dx * side];
      const yaw = Math.atan2(dx, dz);
      const count = Math.ceil(length / (board ? 0.48 : 0.9));
      const depth = length / count;
      for (let j = 0; j < count; j++) {
        const [px, pz] = at((j + 0.5) * depth);
        const [ax, az] = at(j * depth),
          [bx, bz] = at((j + 1) * depth);
        const slope = -Math.atan2(ground(bx, bz) - ground(ax, az), depth);
        const color = board ? ['#936548', '#b18257', '#a77450', '#b98760'][j % 4] : '#cdb584';
        block(
          px,
          ground(px, pz) + (board ? 0.075 : 0.05),
          pz,
          board ? 3.55 : 3.7,
          board ? 0.13 : 0.08,
          depth * (board ? 0.96 : 1.02),
          yaw,
          color,
          slope,
        );
      }
      const spans = Math.ceil(length / 3);
      for (let j = 0; j < spans; j++) {
        const from = (length * j) / spans,
          to = (length * (j + 1)) / spans;
        if (board) {
          for (const side of [-1.83, 1.83]) {
            const [px, pz] = at(from, side);
            block(px, ground(px, pz) + 0.34, pz, 0.13, 0.68, 0.13, yaw, '#734f38');
            block(px, ground(px, pz) + 0.65, pz, 0.16, 0.1, 0.16, yaw, '#f7bd55');
            bar(...at(from, side), ...at(to, side), 0.45, 0.045, 0.045, '#c9ac75');
          }
        } else {
          // Overlapping slats form a visible windbreak along the seaward edge.
          const side = 2.06,
            [px, pz] = at(from, side);
          block(px, ground(px, pz) + 0.83, pz, 0.15, 1.66, 0.16, yaw, '#446157');
          for (let s = from + 0.25; s < to; s += 0.62) {
            const [wx, wz] = at(s, side);
            game.player.colliders.push({ x: wx, z: wz, r: 0.18, top: ground(wx, wz) + 1.54 });
          }
          for (let k = 0; k < 4; k++) {
            bar(
              ...at(from, side),
              ...at(to, side),
              0.29 + k * 0.36,
              0.11,
              0.32,
              k % 2 ? '#52877b' : '#659487',
            );
          }
        }
      }
    }
  }
  function sign(x, z, title, detail, accent) {
    const y = ground(x, z);
    block(x, y + 1.0, z, 0.17, 2, 0.17, 0, '#594b38');
    block(x, y + 2.0, z, 3.12, 0.86, 0.12, 0, '#233b39');
    const canvas = document.createElement('canvas');
    canvas.width = 684;
    canvas.height = 176;
    const c = canvas.getContext('2d');
    c.fillStyle = '#203638';
    c.fillRect(0, 0, 684, 176);
    c.fillStyle = accent;
    c.fillRect(0, 0, 16, 176);
    c.fillStyle = '#fff5cf';
    c.font = 'bold 51px system-ui';
    c.fillText(title, 36, 74);
    c.fillStyle = accent;
    c.font = 'bold 33px system-ui';
    c.fillText(detail, 38, 137);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false });
    const geometry = new T.PlaneGeometry(3.08, 0.8);
    for (const face of [-1, 1]) {
      const panel = new T.Mesh(geometry, material);
      panel.rotation.y = face < 0 ? Math.PI : 0;
      panel.position.set(x, y + 2, z + face * 0.068);
      group.add(panel);
    }
  }
  const meters = (lane) => Math.round(segments[lane].reduce((sum, edge) => sum + edge.length, 0));
  sign(-4.45, 5.4, 'BOARDWALK →', meters('boardwalk') + ' m  /  crosswind', '#ffd66e');
  sign(2.8, 5.4, '← SHELTERED PATH', meters('shelter') + ' m  /  windbreak', '#9ff2cf');
  const windsock = new T.Group(),
    mastY = ground(-4.7, 10);
  block(-4.7, mastY + 1.26, 10, 0.09, 2.52, 0.09, 0, '#d9bd85');
  windsock.position.set(-4.7, mastY + 2.5, 10);
  for (let i = 0; i < 4; i++) {
    const band = new T.Mesh(
      new T.CylinderGeometry(0.23 - i * 0.037, 0.267 - i * 0.037, 0.33, 12, 1, true),
      new T.MeshStandardMaterial({
        color: i % 2 ? '#f4e2bb' : '#dc663d',
        side: T.DoubleSide,
        roughness: 0.9,
      }),
    );
    band.rotation.z = -Math.PI / 2;
    band.position.x = 0.165 + i * 0.33;
    windsock.add(band);
  }
  group.add(windsock);
  const instance = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ roughness: 0.94 }),
    blocks.length,
  );
  const transform = new T.Object3D(),
    color = new T.Color();
  transform.rotation.order = 'YXZ';
  blocks.forEach((b, i) => {
    transform.position.set(b.x, b.y, b.z);
    transform.rotation.set(b.slope, b.yaw, 0, 'YXZ');
    transform.scale.set(b.w, b.h, b.d);
    transform.updateMatrix();
    instance.setMatrixAt(i, transform.matrix);
    instance.setColorAt(i, color.set(b.color));
  });
  instance.receiveShadow = true;
  instance.computeBoundingSphere();
  group.add(instance);
  game.scene.add(group);
  group.updateWorldMatrix(true, true);
  return (gust, time) => {
    windsock.rotation.z = (gust ? -0.08 : -0.52) + Math.sin(time * 5.4) * 0.1;
    windsock.rotation.y = Math.sin(time * 3.1) * 0.18;
    windsock.updateWorldMatrix(false, true);
  };
}
