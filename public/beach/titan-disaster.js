// The actor rigs and their animations stay in the imported game. Only active
// disaster actors receive these materials. Scenery can share the original maps.
export const titanScale = 1.75;
export const titanStorm = { value: 0 };

const emberRim = `
  float edge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.8);
  float heat = smoothstep(0.36, 0.92, edge);
  outgoingLight += vec3(1.05, 0.19, 0.038) * heat;
  #include <opaque_fragment>
`;

function shade(source, tint) {
  const mat = source.clone();
  if (mat.color) mat.color.multiplyScalar(0.53).lerp(tint, 0.19);
  if (mat.isMeshStandardMaterial || mat.isMeshPhongMaterial || mat.isMeshToonMaterial) {
    const cacheKey = source.customProgramCacheKey();
    mat.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile.call(mat, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', emberRim);
    };
    mat.customProgramCacheKey = () => cacheKey + '/titan-ember-v1';
  }
  return mat;
}

export class TitanDisaster {
  constructor(game, three, audio) {
    this.game = game;
    this.three = three;
    this.audio = audio;
    this.actors = new Map();
    this.tint = new three.Color('#342635');
  }

  arrive(actor) {
    if (!actor || this.actors.has(actor.ev.uid)) return;
    // Humanoids and the three-person formation set scale on their individual
    // rigs. A formation's child positions are world coordinates.
    if (!actor.ch && !actor.chars) actor.root.scale.multiplyScalar(titanScale);
    this.actors.set(actor.ev.uid, {
      actor, surfaces: new Map(), materials: new Map(), eyes: [], eyed: new Set(),
      nextScan: 0, nextCall: 0, announced: false,
    });
  }

  prepareModel(owner, model) {
    if (!this.actors.size) return;
    for (let node = owner; node; node = node.parent) {
      for (const state of this.actors.values()) {
        if (node === state.actor.root) {
          this.shadeMeshes(state, model);
          model.userData.titanSurface = true;
          return;
        }
      }
    }
  }

  shadeMeshes(state, model) {
    const { surfaces, materials } = state;
    const materialFor = source => {
      if (!source) return source;
      if (!materials.has(source)) materials.set(source, shade(source, this.tint));
      return materials.get(source);
    };
    model.traverse(node => {
      if (!node.isMesh || !node.material || node.userData.titanEye || surfaces.has(node)) return;
      surfaces.set(node, node.material);
      node.material = Array.isArray(node.material) ? node.material.map(materialFor) : materialFor(node.material);
    });
  }

  scan(state) {
    const actor = state.actor;
    this.shadeMeshes(state, actor.root);
    // Eye bones arrive with the streamed model. Separate each pair by rig so
    // all three performers can keep their own glowing gaze.
    const rigs = actor.chars || [actor.ch || actor];
    for (const rig of rigs) {
      if (state.eyed.has(rig)) continue;
      const root = rig.root;
      const left = root.getObjectByName('L_Eye'), right = root.getObjectByName('R_Eye');
      if (!left || !right) continue;
      const T = this.three, a = new T.Vector3(), b = new T.Vector3();
      left.getWorldPosition(a); right.getWorldPosition(b);
      const span = a.distanceTo(b);
      if (span < 0.01) continue;
      const geo = new T.SphereGeometry(1, 12, 8);
      const mat = new T.MeshBasicMaterial({ color: new T.Color(2.4, .31, .035), toneMapped: false });
      for (const bone of [left, right]) {
        const eye = new T.Mesh(geo, mat);
        const scale = bone.getWorldScale(new T.Vector3());
        eye.userData.titanEye = true;
        eye.scale.set(span * .23 / Math.abs(scale.x), span * .16 / Math.abs(scale.y),
          span * .26 / Math.abs(scale.z));
        bone.add(eye);
        state.eyes.push(eye);
      }
      state.eyed.add(rig);
    }
  }

  release(state) {
    for (const [mesh, material] of state.surfaces) mesh.material = material;
    for (const material of state.materials.values()) material.dispose();
    for (const eye of state.eyes) eye.removeFromParent();
    // Each pair shares a geometry and a material.
    for (let i = 0; i < state.eyes.length; i += 2) {
      state.eyes[i].geometry.dispose();
      state.eyes[i].material.dispose();
    }
  }

  update(now) {
    for (const [id, state] of this.actors) {
      if (!this.game.titans.active.has(id)) {
        this.release(state);
        this.actors.delete(id);
        continue;
      }
      if (now >= state.nextScan) {
        this.scan(state);
        state.nextScan = now + .55;
      }
      if (!this.audible() || now < state.nextCall) continue;
      this.call(state.actor.focusPos, !state.announced);
      state.announced = true;
      state.nextCall = now + 9 + Math.abs(state.actor.ev.seed % 4);
    }
  }

  audible() {
    return this.audio.ctx?.state === 'running' && !this.game.paused && !document.hidden;
  }

  spatial(pos) {
    return this.audio.place(pos.x, pos.y, pos.z,
      { ref: 120, floor: .24, air: true, speedOfSound: true, maxDelay: .38 });
  }

  call(pos, first) {
    const a = this.audio, out = this.spatial(pos), t = a.now() + out.delay;
    const pitch = first ? 117 : 79;
    // Long horn, beating fifth and a band of tearing metal audible on small speakers.
    a.tone('sawtooth', pitch, t, 1.65, .105, out.input, { attack: .25, freqEnd: pitch * .68, freqTime: 1.49 });
    a.tone('triangle', pitch * 1.51, t + .09, 1.85, .15, out.input,
      { attack: .32, freqEnd: pitch * 1.03, freqTime: 1.55, detune: -9 });
    a.noise('pink', t + .16, 1.75, .23, out.input,
      { type: 'bandpass', freq: first ? 760 : 530, freqEnd: 190, freqTime: 1.55, q: 2.2 }, .24);
    a.tone('sine', 66, t + .2, 1.8, .22, out.input, { attack: .18, freqEnd: 37, freqTime: 1.5 });
    if (first) a.tone('triangle', 209, t + 1.3, .76, .09, out.input, { attack: .14, freqEnd: 156 });
  }

  impact(pos, heavy = false) {
    const a = this.audio;
    if (!this.audible() || !a.ok(heavy ? 'titan-crash' : 'titan-tread', heavy ? .8 : .48)) return;
    const out = this.spatial(pos), t = a.now() + out.delay;
    a.tone('sine', heavy ? 112 : 84, t, .65, heavy ? .32 : .2, out.input,
      { freqEnd: 34, freqTime: .45 });
    a.noise('brown', t + .04, heavy ? 1.0 : .44, heavy ? .31 : .19, out.input,
      { type: 'bandpass', freq: heavy ? 970 : 520, freqEnd: 115, freqTime: .4, q: .88 });
  }
}
