import { context, requestExpandedMode } from '@devvit/web/client';
import { isDailyPost } from '../shared/daily-run';
import { puzzleDayFromMs } from '../shared/date';
import { LEFT, UP, WORN, OVERGROWN, adjacent, hasWall } from '../shared/maze';
import { parsePostData, type ParsedPostData } from '../shared/postdata';
import { STRINGS } from '../shared/strings';
import { addTodayMazeButton, practiceLabel } from './archive';

function shape(name: string, attrs: Record<string, string | number>): SVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  return element;
}

function preview({ maze, heat, finalHeat, route }: ParsedPostData): SVGElement {
  const { side } = maze;
  const activity = finalHeat ?? heat;
  const previewLabel = activity.levels.some((level) => level > 0)
    ? finalHeat ? STRINGS.daily.finalTrails : STRINGS.daily.priorTrails
    : STRINGS.practice.board;
  const board = shape('svg', { viewBox: `0 0 ${side} ${side}`, role: 'img',
    'aria-label': previewLabel, class: 'preview' });
  const row = (cell: number) => Math.floor(cell / side);
  const col = (cell: number) => cell % side;
  const walls = [`M${side} 0v${side}H0`];
  maze.states.forEach((state, cell) => {
    const x = col(cell);
    const y = row(cell);
    const level = activity.levels[cell] ?? 0;
    if (state === OVERGROWN) board.append(shape('rect', { x, y, width: 1, height: 1, class: 'hedge' }));
    if (state === WORN) board.append(shape('rect', { x, y, width: 1, height: 1, class: 'worn' }));
    if (level > 0) board.append(shape('rect', { x, y, width: 1, height: 1,
      class: 'heat', opacity: 0.15 + 0.12 * level }));
    if (hasWall(maze, cell, UP)) walls.push(`M${x} ${y}h1`);
    if (hasWall(maze, cell, LEFT)) walls.push(`M${x} ${y}v1`);
  });
  board.append(shape('path', { d: walls.join(' '), class: 'walls' }));
  if (route && !finalHeat) {
    let cell = maze.start;
    const points = [`${col(cell) + 0.5},${row(cell) + 0.5}`];
    for (const move of route) {
      const next = adjacent(side, cell, move);
      if (next === null) break;
      cell = next;
      points.push(`${col(cell) + 0.5},${row(cell) + 0.5}`);
    }
    board.append(shape('polyline', { points: points.join(' '), class: 'route' }));
  }
  board.append(shape('circle', { cx: col(maze.start) + 0.5, cy: row(maze.start) + 0.5,
    r: 0.28, class: 'start' }));
  board.append(shape('rect', { x: col(maze.exit) + 0.25, y: row(maze.exit) + 0.25,
    width: 0.5, height: 0.5, class: 'exit' }));
  return board;
}

function legend(parsed: ParsedPostData): HTMLElement | null {
  const hasWorn = parsed.maze.states.includes(WORN);
  const hasOvergrown = parsed.maze.states.includes(OVERGROWN);
  if (!hasWorn && !hasOvergrown) return null;
  const row = document.createElement('div');
  row.className = 'legend';
  const add = (kind: string, label: string) => {
    const item = document.createElement('span');
    const swatch = document.createElement('i');
    swatch.className = kind;
    item.append(swatch, document.createTextNode(label));
    row.append(item);
  };
  if (hasWorn) add('worn-swatch', STRINGS.daily.legendWorn);
  if (hasOvergrown) add('hedge-swatch', STRINGS.daily.legendOvergrown);
  return row;
}

function expandedButton(text: string, entry: 'game' | 'practice'): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', (event) => requestExpandedMode(event, entry));
  return button;
}

const root = document.getElementById('root');
if (root) {
  const postData = context?.postData;
  const daily = parsePostData(postData);
  const practice = !isDailyPost(postData);
  const archived = daily.ok && (daily.value.data.status !== 'live' ||
    daily.value.data.day < puzzleDayFromMs(Date.now()));
  if (daily.ok && !archived) root.classList.add('daily');

  const header = document.createElement('div');
  header.className = 'app-header';
  const label = document.createElement('p');
  label.className = 'eyebrow';
  label.textContent = STRINGS.gameName;
  const title = document.createElement('h1');
  title.textContent = daily.ok ? STRINGS.daily.number(daily.value.data.n) : STRINGS.gameName;
  header.append(label, title);

  const description = document.createElement('p');
  description.className = 'hook';
  if (daily.ok) {
    const closed = daily.value.data.status === 'closed' ||
      (daily.value.data.status === 'live' && daily.value.data.day < puzzleDayFromMs(Date.now()));
    const activity = daily.value.finalHeat ?? daily.value.heat;
    description.textContent = closed ? STRINGS.daily.closed :
      daily.value.data.status === 'skipped' ? STRINGS.daily.skipped :
      daily.value.data.hook ? daily.value.data.hook :
      daily.value.data.seed ? STRINGS.daily.hookFresh :
      activity.levels.some((level) => level > 0) ? STRINGS.daily.hookWorn : '';
  } else {
    description.textContent = practice ? STRINGS.practice.note : STRINGS.daily.unavailable;
  }

  root.replaceChildren(header);
  if (archived) {
    const actions = document.createElement('div');
    actions.className = 'archive-actions';
    actions.append(expandedButton(practiceLabel, 'practice'));
    if (daily.value.data.status !== 'skipped') actions.append(expandedButton('View results', 'game'));
    addTodayMazeButton(actions);
    root.append(description, actions);
  } else if (daily.ok) {
    const play = expandedButton(STRINGS.play, 'game');
    play.className = 'daily-play';
    root.append(play);
  }
  if (daily.ok && (!archived || daily.value.finalHeat)) {
    const panel = document.createElement('div');
    panel.className = 'maze-panel';
    panel.append(preview(daily.value));
    root.append(panel);
    if (!archived) {
      const chips = document.createElement('div');
      chips.className = 'chips';
      for (const text of [STRINGS.daily.chipPar(daily.value.data.par), STRINGS.daily.chipBudget(daily.value.data.budget)]) {
        const chip = document.createElement('span');
        chip.textContent = text;
        chips.append(chip);
      }
      root.append(chips, description);
    }
    const key = legend(daily.value);
    if (key) root.append(key);
  } else if (!archived) {
    root.append(description);
    if (practice) root.append(expandedButton(STRINGS.play, 'game'));
  }
}
