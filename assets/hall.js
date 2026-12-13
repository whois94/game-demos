'use strict';

const root = document.documentElement;
const theme = document.querySelector('.theme');
const games = document.querySelector('#games');
const template = document.querySelector('#game');
const statusLine = document.querySelector('#status');
const count = document.querySelector('.count');
const controlNames = new Map([
  ['keyboard', '键盘'], ['mouse', '鼠标'], ['touch', '手机触控'],
  ['touch-landscape', '手机横屏'], ['gamepad', '手柄']
]);

function syncThemeButton() {
  const dark = root.dataset.theme === 'dark';
  theme.setAttribute('aria-pressed', String(dark));
  theme.title = dark ? '切换到浅色模式' : '切换到深色模式';
}
theme.hidden = false;
syncThemeButton();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncThemeButton();
  try { localStorage.setItem('game-demos-theme', root.dataset.theme); } catch {}
});

function makeCard(game, first) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.href = './' + game.slug + '/';
  const heading = card.querySelector('h2');
  heading.id = 'title-' + game.slug;
  heading.textContent = game.title;
  const play = card.querySelector('.play');
  play.id = 'play-' + game.slug;
  card.setAttribute('aria-labelledby', heading.id + ' ' + play.id);
  card.querySelector('.subtitle').textContent = game.subtitle || '';
  card.querySelector('.description').textContent = game.description || '';

  const image = card.querySelector('img');
  image.addEventListener('error', () => {
    image.src = './assets/pad.svg';
    image.className = 'placeholder';
  }, { once: true });
  if (first) image.fetchPriority = 'high';
  else image.loading = 'lazy';
  image.src = './covers/' + game.slug + '.webp';

  for (const tag of game.tags || []) {
    const item = document.createElement('li');
    item.textContent = tag;
    card.querySelector('.tags').append(item);
  }
  for (const key of game.controls || []) {
    if (!controlNames.has(key)) continue;
    const item = document.createElement('li');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'icon');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + key);
    svg.append(use);
    item.append(svg, controlNames.get(key));
    card.querySelector('.controls').append(item);
  }
  return card;
}

async function loadGames() {
  const waiting = setTimeout(() => { statusLine.textContent = '正在读取游戏列表…'; }, 350);
  try {
    const response = await fetch('./games.json');
    if (!response.ok) throw Error('清单读取失败');
    const list = await response.json();
    if (!Array.isArray(list)) throw Error('清单格式错误');
    const seen = new Set();
    for (const game of list) {
      if (typeof game?.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(game.slug) ||
          ['assets', 'covers'].includes(game.slug) || seen.has(game.slug) ||
          typeof game.title !== 'string' || !game.title.trim() ||
          !Array.isArray(game.tags ?? []) || !Array.isArray(game.controls ?? [])) continue;
      games.append(makeCard(game, seen.size === 0));
      seen.add(game.slug);
    }
    if (seen.size === 0 && list.length) throw Error('没有有效的游戏条目');
    count.textContent = '共 ' + seen.size + ' 款';
    count.hidden = false;
    statusLine.textContent = seen.size ? '' : '还没有上架的游戏。';
  } catch {
    statusLine.textContent = '游戏列表加载失败。';
    const retry = document.createElement('button');
    retry.textContent = '重新加载';
    retry.addEventListener('click', () => location.reload());
    statusLine.append(retry);
  } finally {
    clearTimeout(waiting);
  }
}
loadGames();
