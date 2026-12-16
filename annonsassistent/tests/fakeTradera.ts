import type { AddressInfo } from 'node:net';
import express from 'express';

/**
 * En liten kopia av Traderas formulär för ny annons, byggd efter hur den riktiga
 * sidan såg ut 2026-12-16. Publicera, Förhandsgranska och intygandet registrerar
 * varje klick, så att testerna kan visa att roboten aldrig rör dem.
 */
export interface FakeTraderaOptions {
  loggedIn?: boolean;
  aiTitle?: string;
  aiParagraphs?: string[];
  aiDelayMs?: number;
}

export async function startFakeTradera(opts: FakeTraderaOptions = {}) {
  const events: string[] = [];
  const drafts = new Set<string>(['annatutkast1']);
  let next = 0;
  const app = express();

  app.post('/event/:name', (req, res) => {
    events.push(req.params.name);
    res.end();
  });

  app.get('/login', (_req, res) => res.send('<h1>Logga in</h1>'));

  app.get('/selling/new', (_req, res) => {
    if (!opts.loggedIn) return res.redirect('/login?returnUrl=%2Fselling%2Fnew');
    const id = `utkast${++next}`;
    drafts.add(id);
    res.redirect(`/selling/draft/${id}`);
  });

  app.get('/selling/draft/:id', (_req, res) => {
    const title = JSON.stringify(opts.aiTitle ?? 'JBL Bluetooth-högtalare');
    const paragraphs = JSON.stringify(opts.aiParagraphs ?? ['JBL-högtalare i svart.', 'Bärrem ingår.']);
    res.send(`<!doctype html><meta charset="utf-8"><main>
      <h1>Skapa annons</h1>
      <input type="file" name="imageInput" multiple accept="image/jpeg,image/png,image/gif">
      <div id="form" hidden>
        <input id="shortDescription" name="shortDescription" value="">
        <div contenteditable="true" id="tip-tap-editor"></div>
      </div>
      <div><button type="button" id="publishAutoFillCheckbox" role="checkbox" onclick="ev('intygar')"><span>Jag intygar att annonsens innehåll är korrekt</span></button></div>
      <button data-verify-test-preview-btn="true" onclick="ev('forhandsgranska')">Förhandsgranska</button>
      <button data-verify-test-btn-publish="true" onclick="ev('publicera')">Publicera</button>
      <button data-test-syi-continue-button="true" hidden>Fortsätt</button>
    </main><script>
      const ev = (n) => fetch('/event/' + n, { method: 'POST' });
      const input = document.querySelector('input[type=file]');
      const cont = document.querySelector('[data-test-syi-continue-button]');
      input.addEventListener('change', () => { ev('bilder-' + input.files.length); cont.hidden = false; });
      cont.addEventListener('click', () => {
        ev('fortsatt');
        document.getElementById('form').hidden = false;
        setTimeout(() => {
          document.getElementById('shortDescription').value = ${title};
          document.getElementById('tip-tap-editor').innerHTML = ${paragraphs}.map((p) => '<p>' + p + '</p>').join('');
        }, ${opts.aiDelayMs ?? 300});
      });
    </script>`);
  });

  app.get('/selling', (_req, res) => {
    const rows = [...drafts]
      .map((id) => `<li><a href="/selling/draft/${id}?syi_entry=drafts_index">${id}</a>
        <button aria-label="Fler alternativ" onclick="menu('${id}')">⋮</button></li>`)
      .join('');
    res.send(`<!doctype html><meta charset="utf-8"><main><ul>${rows}</ul><div id="menu"></div></main><script>
      function menu(id) {
        document.getElementById('menu').innerHTML =
          '<div role="menu"><div role="menuitem" tabindex="0" onclick="ask(\\'' + id + '\\')">Radera utkast</div></div>';
      }
      function ask(id) {
        document.getElementById('menu').innerHTML = '<div role="dialog"><p>Är du säker?</p>' +
          '<button>Avbryt</button><button onclick="del(\\'' + id + '\\')">Ta bort</button></div>';
      }
      async function del(id) {
        await fetch('/delete/' + id, { method: 'POST' });
        location.reload();
      }
    </script>`);
  });

  app.post('/delete/:id', (req, res) => {
    drafts.delete(req.params.id);
    events.push(`radera-${req.params.id}`);
    res.end();
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    events,
    drafts,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
