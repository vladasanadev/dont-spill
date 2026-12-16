import { moonDirection } from './sky-art.js';

export class ShoreSecrets {
  constructor(game, T, sounds) {
    this.game = game;
    this.sounds = sounds;
    this.key = 'dont-spill.shore-secrets.v1.' + game.style.id;
    this.found = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(this.key));
      if (Array.isArray(saved)) this.found = new Set(saved);
    } catch {}
    this.held = { moon: 0, duck: 0 };
    this.forward = new T.Vector3();
    this.toDuck = new T.Vector3();
    this.moon = new T.Vector3(...moonDirection).normalize();
    const x = 9.9, z = 9.7, y = game.player.groundAt(x, z);
    const plinth = new T.Mesh(new T.CylinderGeometry(0.48, 0.57, 0.52, 12),
      new T.MeshStandardMaterial({ color: '#76aaa0', roughness: 0.86 }));
    plinth.position.set(x, y + 0.25, z);
    plinth.receiveShadow = true;
    plinth.name = 'Shelter milepost';
    const duck = new T.Group();
    duck.name = 'Rubber duck debugger';
    duck.position.set(x, y + 0.55, z);
    duck.rotation.y = 1.05;
    const geo = new T.SphereGeometry(1, 16, 10);
    const material = color => new T.MeshStandardMaterial({ color, roughness: 0.36 });
    const yellow = material('#ffce38'), orange = material('#ff8449'), shades = material('#273741');
    function piece(px, py, pz, sx, sy, sz, mat) {
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(px, py, pz);
      mesh.scale.set(sx, sy, sz);
      duck.add(mesh);
      return mesh;
    }
    piece(0, 0.23, 0, 0.36, 0.25, 0.45, yellow);
    piece(0, 0.49, 0.19, 0.24, 0.24, 0.23, yellow);
    piece(0, 0.1, -0.32, 0.18, 0.12, 0.25, yellow).rotation.x = 0.42;
    piece(0, 0.44, 0.42, 0.16, 0.055, 0.14, orange);
    piece(0, 0.54, 0.36, 0.21, 0.052, 0.06, shades);
    for (const side of [-1, 1]) {
      piece(side * 0.13, 0.535, 0.36, 0.095, 0.078, 0.065, shades);
      piece(side * 0.30, 0.25, -0.03, 0.095, 0.14, 0.22, yellow).rotation.x = -0.2;
    }
    this.duck = duck;
    this.duckEye = new T.Vector3(x, y + 1.0, z);
    this.nod = 0;
    game.scene.add(plinth, duck);
    plinth.updateMatrixWorld(true);
    duck.updateMatrixWorld(true);
    game.player.colliders.push({ x, z, r: 0.44, top: y + 0.52 });
  }

  clear() {
    this.found.clear();
    try { localStorage.removeItem(this.key); } catch {}
  }

  discover(id) {
    this.found.add(id);
    try { localStorage.setItem(this.key, JSON.stringify([...this.found])); } catch {}
    if (id === 'duck') {
      this.nod = 1.5;
      this.game.hud.toast('<b>Rubber duck debugging</b> · Your code passed the quack review.', 'good', 5);
      this.sounds.tone(425, 244, 0.14, 0.075);
      this.sounds.tone(475, 211, 0.21, 0.065, 0.17);
    } else {
      this.game.hud.toast('<b>Lunar audit</b> · The moon declined your expense report.', 'good', 5);
      [587.33, 880, 1174.66].forEach((hz, i) => this.sounds.tone(hz, hz, 0.56, 0.054, i * 0.17));
    }
  }

  watch(id, looking, dt, seconds) {
    if (this.found.has(id)) return;
    this.held[id] = looking ? this.held[id] + dt : 0;
    if (this.held[id] >= seconds) this.discover(id);
  }

  update(dt) {
    if (this.nod > 0) {
      this.nod = Math.max(0, this.nod - dt);
      this.duck.rotation.x = Math.sin(this.nod * 13) * this.nod * 0.16;
      this.duck.updateMatrixWorld(true);
    }
    if (this.found.has('moon') && this.found.has('duck')) return;
    const camera = this.game.camera;
    camera.getWorldDirection(this.forward);
    this.watch('moon', this.forward.dot(this.moon) > 0.997, dt, 1.65);
    this.toDuck.subVectors(this.duckEye, camera.position);
    const close = this.toDuck.lengthSq() < 18;
    this.watch('duck', close && this.forward.dot(this.toDuck.normalize()) > 0.977, dt, 0.72);
  }
}
