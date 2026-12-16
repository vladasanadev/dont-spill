import { buildRoutes, laneAt, routeNames, traveledRoute } from './routes.js';
import { DeliverySounds } from './delivery-sounds.js';
import { ShoreSecrets } from './shore-secrets.js';
import { Receipts } from './receipts.js';
import { duration, litres } from './receipt-card.js';

export class DeliveryRun {
  constructor(game, three, audio) {
    this.game = game;
    this.clock = 0;
    this.zone = 'beach';
    this.gustUntil = 0;
    this.nextGust = 0;
    this.active = null;
    this.animateWind = buildRoutes(game, three);
    this.sounds = new DeliverySounds(audio);
    this.secrets = new ShoreSecrets(game, three, this.sounds);
    this.receipts = new Receipts(game);
  }

  scoop(added, previousFill) {
    if (added <= 0) return;
    const { x, z } = this.game.player.pos;
    if (!this.active || previousFill < 0.002) {
      this.active = {
        started: this.clock,
        scooped: 0,
        x,
        z,
        boardwalk: 0,
        shelter: 0,
        vessel: this.game.eco.vessel,
      };
    }
    this.active.scooped += added;
  }

  update(dt) {
    const g = this.game,
      p = g.player;
    this.zone = laneAt(p.pos.x, p.pos.z);
    if (dt <= 0 || g.paused || g.shop.open || document.hidden) return;
    this.secrets.update(dt);
    this.clock += dt;
    this.animateWind(this.clock < this.gustUntil, this.clock);
    const run = this.active;
    if (!run || g.fill <= 0.001) return;
    const distance = Math.hypot(p.pos.x - run.x, p.pos.z - run.z);
    if (this.zone !== 'beach' && distance < 3) run[this.zone] += distance;
    run.x = p.pos.x;
    run.z = p.pos.z;
    if (this.zone === 'boardwalk' && p.moving && this.clock >= this.nextGust) {
      this.gustUntil = this.clock + 0.8;
      this.nextGust = this.clock + 3.15;
      this.sounds.gust();
    }
  }

  footstep(surface) {
    if (this.zone === 'boardwalk' && surface !== 'water') return 'wood';
    return surface;
  }

  lossRate(baseRate) {
    if (this.zone === 'shelter') return baseRate * 0.25;
    const g = this.game,
      p = g.player;
    if (this.zone !== 'boardwalk' || !p.moving) return baseRate;
    const gust = this.gustUntil > this.clock ? 0.039 : 0.006;
    return baseRate * 1.12 + g.fill * gust * (p.sprinting ? 1.7 : 1);
  }

  carriedStep() {
    const g = this.game;
    if (g.fill > 0 && g.player.stepCount % 3 === 0 && (this.zone === 'boardwalk' || g.player.sprinting)) {
      this.sounds.slosh(Math.min(1, g.fill / g.capacity));
    }
  }

  takeRun() {
    const run = this.active;
    this.active = null;
    return run;
  }

  finish(shot, lab, delivered, retained, pay) {
    // A throw may land after the player starts the next load. The projectile owns its original run.
    const run = shot ? shot.trip : this.takeRun();
    const scooped = run?.scooped || delivered / Math.max(0.000001, retained || 1);
    const ratio = Math.min(1, Math.max(0, delivered / scooped));
    const route = run ? traveledRoute(run) : 'beach';
    const record = {
      player: this.game.eco.name,
      lab,
      trip: this.game.eco.stats.trips,
      route,
      vessel: run?.vessel || this.game.eco.vessel,
      scooped,
      delivered,
      ratio,
      seconds: run ? Math.max(0, this.clock - run.started) : null,
      tokens: pay,
      windfall: Math.round(pay * 1000),
    };
    this.receipts.record(record);
    this.sounds.paid(ratio);
    return [
      routeNames[route] + ' · ' + duration(record.seconds),
      litres(delivered) + ' / ' + litres(scooped) + ' L kept · ' + Math.round(ratio * 100) + '%',
    ];
  }
}
