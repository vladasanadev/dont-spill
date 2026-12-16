export class ShoreTitle {
  constructor(labs, logo, economy) {
    this.name = economy.name === 'Intern' ? '' : economy.name;
    this.el = document.createElement('section');
    this.el.id = 'shore-entry';
    this.el.setAttribute('aria-labelledby', 'shore-prompt');
    const panel = document.createElement('div');
    panel.className = 'lab-picker';
    const prompt = document.createElement('h1');
    prompt.id = 'shore-prompt';
    prompt.textContent = 'Pick a lab to play';
    const row = document.createElement('div');
    row.className = 'lab-buttons';
    for (const lab of labs) {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = lab.name;
      button.dataset.lab = lab.id;
      button.setAttribute('aria-label', 'Play for ' + lab.name);
      const mark = document.createElement('img');
      mark.src = logo(lab.id, 96);
      mark.alt = '';
      mark.width = mark.height = 48;
      button.append(mark);
      button.addEventListener('click', () => {
        if (this.started) return;
        this.started = true;
        const name = this.name || 'Intern ' + Math.floor(1000 + Math.random() * 9000);
        this.onStart(name, lab.id);
      });
      row.append(button);
    }
    this.partyNote = document.createElement('small');
    this.partyNote.hidden = true;
    panel.append(prompt, row, this.partyNote);
    this.el.append(panel);
    document.body.append(this.el);
  }

  suggestName(name) {
    if (!this.name) this.name = name.trim().slice(0, 16);
  }

  party(invite) {
    this.partyNote.hidden = !invite;
    this.partyNote.textContent = invite ? invite.who + ' ' + invite.rest : '';
  }

  hide() {
    this.el.remove();
  }
}

export function wireReceiptName(panel, economy) {
  const input = panel.querySelector('[data-receipt-name]');
  input.value = economy.name;
  input.addEventListener('change', () => {
    const name = input.value.trim().slice(0, 16);
    if (name) {
      economy.name = name;
      economy.save();
    }
    input.value = economy.name;
  });
}
