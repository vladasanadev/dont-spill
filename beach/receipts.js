import { description, drawCard, playLink, shareText } from './receipt-card.js';
import { routeNames } from './routes.js';

function valid(r) {
  return (
    r &&
    Object.hasOwn(routeNames, r.route) &&
    typeof r.player === 'string' &&
    typeof r.lab === 'string' &&
    [r.trip, r.scooped, r.delivered, r.tokens, r.windfall, r.ratio].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) &&
    r.ratio <= 1 &&
    (r.seconds === null || (Number.isFinite(r.seconds) && r.seconds >= 0))
  );
}

export class Receipts {
  constructor(game) {
    this.game = game;
    this.key = 'dont-spill.receipts.v1.' + game.style.id;
    this.bests = {};
    try {
      const data = JSON.parse(localStorage.getItem(this.key));
      if (valid(data?.last)) this.last = data.last;
      if (data?.bests && typeof data.bests === 'object') this.bests = data.bests;
    } catch {
      /* Storage may be unavailable in a private window. */
    }
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'delivery-receipt-button';
    this.button.textContent = 'Receipt';
    this.button.title = 'Open last delivery receipt (I)';
    this.button.hidden = !this.last;
    document.querySelector('#tokens').append(this.button);
    this.button.addEventListener('click', () => this.open());
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-delivery-receipt]')) this.open();
    });
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.dialog?.open) {
          e.stopImmediatePropagation();
          if (e.key === 'Escape') {
            e.preventDefault();
            this.close();
          }
          return;
        }
        if (
          e.code === 'KeyI' &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          this.last &&
          game.mode === 'play' &&
          !game.chatOpen &&
          !e.target.closest('input,textarea,[contenteditable="true"]')
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.open();
        }
      },
      true,
    );
    window.addEventListener(
      'keyup',
      (e) => {
        if (this.dialog?.open) e.stopImmediatePropagation();
      },
      true,
    );
  }

  attachTouch(controls) {
    // The mobile movement zones cover the HUD. Keep this tap target in the
    // controls layer alongside the existing shop and pause buttons.
    controls.append(this.button);
  }

  record(ticket) {
    const key = ticket.route + '|' + ticket.vessel,
      old = this.bests[key];
    const hasBest = Number.isFinite(old?.ratio);
    ticket.first = !hasBest;
    const wins =
      !hasBest ||
      ticket.ratio > old.ratio + 0.00001 ||
      (Math.abs(ticket.ratio - old.ratio) <= 0.00001 &&
        ticket.seconds != null &&
        (old.seconds == null || ticket.seconds < old.seconds));
    ticket.isBest = hasBest && wins;
    if (wins) this.bests[key] = { ratio: ticket.ratio, seconds: ticket.seconds };
    this.last = ticket;
    this.button.hidden = false;
    try {
      localStorage.setItem(this.key, JSON.stringify({ last: ticket, bests: this.bests }));
    } catch {
      /* Still exportable in memory. */
    }
  }

  clear() {
    this.last = null;
    this.bests = {};
    this.button.hidden = true;
    try {
      localStorage.removeItem(this.key);
    } catch {
      /* Memory has been cleared. */
    }
  }

  open() {
    if (!this.last || this.dialog?.open) return;
    const ticket = this.last,
      game = this.game;
    const dialog = document.createElement('dialog');
    this.dialog = dialog;
    dialog.className = 'delivery-ticket';
    dialog.setAttribute('aria-label', 'Delivery receipt');
    dialog.innerHTML = `<div class="ticket-layout"><canvas role="img"></canvas><section>
      <h2>Your delivery receipt</h2><p class="ticket-summary"></p>
      <button type="button" class="ticket-save" disabled>Save PNG</button>
      <button type="button" class="ticket-share" hidden>Share image…</button>
      <a class="ticket-post" target="_blank" rel="noopener noreferrer">Post on X ↗</a>
      <p class="ticket-help">To include the card on X, save the PNG and attach it to your post.</p>
      <p class="ticket-status" role="status"></p>
      <button type="button" class="ticket-close" autofocus>Back to game</button>
    </section></div>`;
    const canvas = dialog.querySelector('canvas'),
      save = dialog.querySelector('.ticket-save'),
      share = dialog.querySelector('.ticket-share'),
      status = dialog.querySelector('.ticket-status');
    const summary = description(ticket),
      caption = shareText(ticket);
    dialog.querySelector('.ticket-summary').textContent = summary;
    canvas.setAttribute('aria-label', summary);
    drawCard(canvas, ticket);
    const intent = new URL('https://twitter.com/intent/tweet');
    intent.search = new URLSearchParams({ text: caption, url: playLink }).toString();
    dialog.querySelector('.ticket-post').href = intent.href;
    dialog.querySelector('.ticket-close').onclick = () => this.close();
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    const wasPaused = game.paused,
      wasLocked = game.input.locked;
    game.setPaused(true);
    game.input.exitLock();
    game.input.keys.clear();
    game.input.down.clear();
    game.input.endFrame();
    document.body.append(dialog);
    dialog.showModal();
    dialog.addEventListener(
      'close',
      () => {
        dialog.remove();
        this.dialog = null;
        if (!wasPaused) {
          game.setPaused(false);
          if (wasLocked && !game.shop.open) game.input.requestLock();
        }
      },
      { once: true },
    );
    const filename = 'spill-the-water-' + ticket.route + '-' + String(ticket.trip).padStart(3, '0') + '.png';
    canvas.toBlob((blob) => {
      if (!dialog.open) return;
      if (!blob) {
        status.textContent = 'The browser could not make this PNG. Try opening the receipt again.';
        return;
      }
      save.disabled = false;
      save.onclick = () => {
        const url = URL.createObjectURL(blob),
          link = document.createElement('a');
        link.href = url;
        link.download = filename;
        dialog.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        status.textContent = 'PNG ready in your downloads.';
      };
      if (typeof File !== 'function' || !navigator.canShare || !navigator.share) return;
      const file = new File([blob], filename, { type: 'image/png' });
      const payload = { files: [file], text: caption + ' ' + playLink };
      if (!navigator.canShare(payload)) return;
      share.hidden = false;
      share.onclick = async () => {
        try {
          await navigator.share(payload);
        } catch (e) {
          if (e.name !== 'AbortError') status.textContent = 'Use Save PNG to share the card as an image.';
        }
      };
    }, 'image/png');
  }

  close() {
    this.dialog?.close();
  }
}
