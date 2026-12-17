interface CopyEnv {
  clipboard?: { writeText(t: string): Promise<void> };
  execCopy: (t: string) => boolean;
}

/** Kopierar via en dold textarea. Fungerar även över vanlig HTTP. */
function execCopyInDom(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

const browserEnv = (): CopyEnv => ({
  // Saknas när appen nås över HTTP (inte säker anslutning).
  clipboard: typeof navigator !== 'undefined' ? navigator.clipboard : undefined,
  execCopy: execCopyInDom,
});

export async function copyText(text: string, env: CopyEnv = browserEnv()): Promise<boolean> {
  if (env.clipboard) {
    try {
      await env.clipboard.writeText(text);
      return true;
    } catch {
      // faller tillbaka nedan
    }
  }
  return env.execCopy(text);
}
