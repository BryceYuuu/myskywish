export function wrapPostcardText(text: string, measure: (text: string) => number, maxWidth: number, maxLines = 5): string[] {
  const lines: string[] = []; let line = '';
  for (const character of Array.from(text.replace(/\r/g, ''))) {
    if (character === '\n' || (line && measure(line + character) > maxWidth)) {
      lines.push(line); line = character === '\n' ? '' : character;
      if (lines.length === maxLines) { const last = lines.pop() ?? ''; lines.push(last.replace(/.{0,2}$/u, '') + '…'); return lines; }
    } else line += character;
  }
  if (line) lines.push(line);
  return lines;
}

/** Local composition of existing artwork and the user's text; no upload or remote service. */
export async function exportPostcard({ image, city, caption, date, title, filename }: { image: string; city: string; caption?: string; date: string; title: string; filename: string }) {
  const artwork = new Image(); artwork.decoding = 'async'; artwork.src = image; await artwork.decode();
  await document.fonts.ready;
  const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1200;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('暂时无法生成明信片，请重试。');
  const sky = ctx.createLinearGradient(0, 0, 0, 960); sky.addColorStop(0, '#171f3a'); sky.addColorStop(.52, '#596b8b'); sky.addColorStop(1, '#c5becd'); ctx.fillStyle = sky; ctx.fillRect(0, 0, 1600, 1200);
  ctx.fillStyle = '#f7e2bd';
  for (let i = 0; i < 65; i++) { const x = ((i * 479) % 1560) + 20, y = ((i * 137) % 450) + 20; ctx.globalAlpha = .18 + (i % 4) * .12; ctx.beginPath(); ctx.arc(x, y, i % 5 ? 1.2 : 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  const ratio = Math.min(1480 / artwork.width, 790 / artwork.height); const width = artwork.width * ratio, height = artwork.height * ratio;
  ctx.drawImage(artwork, (1600 - width) / 2, 100 + (790 - height) / 2, width, height);
  ctx.fillStyle = '#f8f5f0'; ctx.fillRect(0, 910, 1600, 290);
  ctx.fillStyle = '#252c3d'; ctx.font = '500 54px system-ui, sans-serif'; ctx.fillText(city, 84, 1005);
  ctx.fillStyle = '#737586'; ctx.font = '22px system-ui, sans-serif'; ctx.fillText(date, 84, 1050);
  ctx.font = '24px system-ui, sans-serif';
  const lines = wrapPostcardText(caption || title, text => ctx.measureText(text).width, 810, 4);
  lines.forEach((line, index) => ctx.fillText(line, 680, 977 + index * 41));
  ctx.font = '17px system-ui, sans-serif'; ctx.fillStyle = '#898797'; ctx.fillText(title, 84, 1146);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('暂时无法生成明信片，请重试。')), 'image/png'));
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${filename.replace(/[^a-zA-Z0-9_-]/g, '') || 'cloud-postcard'}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
